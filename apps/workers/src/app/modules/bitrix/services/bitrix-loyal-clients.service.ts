import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { Job } from 'bullmq';
import {
	BitrixService,
	ClientEntity,
	ClientStatDayEntity,
	RealizationService,
	RealizationSummaryFilterType,
	ClientHistoryEntity,
	ClientHistoryRepository,
	ClientService,
} from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import {
	BITRIX_DEAL_CLIENT_TYPE_UF_FIELD,
	BITRIX_DEAL_DEPARTMENT_UF_FIELD,
	getBitrixClientTypeValueFromTypeServiceIds,
	getBitrixDepartmentValueByTitle,
	BITRIX_ASSIGNED_BY_FALLBACK_ID,
	Bitrix24Config,
} from '@ets/config';
import { MAX_DIFF_LOGS_PER_BATCH } from '../constants/bitrix-loyal-clients.constants';
import type {
	BitrixClientDealSnapshot,
	BitrixClientDealSnapshotFunnel12,
	BitrixClientDealSnapshotFunnel16,
} from '../types/bitrix-loyal-clients.types';
import { isFunnel12 } from '../types/bitrix-loyal-clients.types';

interface SaleSummary {
	clientId?: number;
	month?: string; // Строка в формате "YYYY-MM-DD" из date_trunc('month', ...)
	sum?: number;
}

type BitrixDealFields = Record<string, string | number>;

// Константы
const BATCH_LIMIT = 50;

/**
 * Утилиты для проверки
 */
const isValidDealId = (dealId: unknown): dealId is number => {
	return dealId != null && dealId !== 0 && !isNaN(Number(dealId));
};

const isNotFoundError = (error: Error | null): boolean => {
	if (!error) return false;
	const errorMessage = error.message || String(error);
	return (
		errorMessage.includes('NOT_FOUND') ||
		errorMessage.includes('не найдена') ||
		errorMessage.includes('не найден') ||
		errorMessage.includes('Элемент не найден')
	);
};

/**
 * Нормализует сохраненный snapshot из БД
 * Для воронки 16 не включает monthsWithSales и opportunity
 */
const normalizeStoredSnapshot = (
	bitrix: ClientEntity['bitrix'],
): Partial<BitrixClientDealSnapshot> | null => {
	if (!bitrix) return null;

	const base = {
		dealId: bitrix.dealId,
		categoryId: bitrix.categoryId ?? null,
		departmentValue: bitrix.departmentValue ?? null,
		assignedById: bitrix.assignedById ?? BITRIX_ASSIGNED_BY_FALLBACK_ID,
		clientTypeValue: bitrix.clientTypeValue ?? null,
		potential: bitrix.potential ?? 0,
		stageId: bitrix.stageId ?? bitrix.stage ?? null,
	};

	// Для воронки 12 включаем monthsWithSales, opportunity, responsibleMonths, lastSuccessfulCallDate, monthsWithoutPurchaseSinceResponsible и monthsWithoutPurchase
	// ВАЖНО: Если поля отсутствуют в исходных данных (undefined), не добавляем их в snapshot
	// Это нужно для корректного определения изменений в старых записях
	if (base.categoryId === 12) {
		const result: Partial<BitrixClientDealSnapshotFunnel12> = {
			...base,
			categoryId: 12,
			monthsWithSales: bitrix.monthsWithSales ?? 0,
			opportunity: bitrix.opportunity ?? 0,
		};

		// Добавляем новые поля только если они были в исходных данных
		if (bitrix.responsibleMonths !== undefined) {
			result.responsibleMonths = bitrix.responsibleMonths ?? 0;
		}
		if (bitrix.lastSuccessfulCallDate !== undefined) {
			result.lastSuccessfulCallDate = bitrix.lastSuccessfulCallDate ?? null;
		}
		if (bitrix.monthsWithoutPurchaseSinceResponsible !== undefined) {
			result.monthsWithoutPurchaseSinceResponsible =
				bitrix.monthsWithoutPurchaseSinceResponsible ?? 0;
		}
		if (bitrix.monthsWithoutPurchase !== undefined) {
			result.monthsWithoutPurchase = bitrix.monthsWithoutPurchase ?? 0;
		}

		return result;
	}

	// Для воронки 16 не включаем эти поля
	if (base.categoryId === 16) {
		return {
			...base,
			categoryId: 16,
		} as Partial<BitrixClientDealSnapshotFunnel16>;
	}

	// Если categoryId не определен, возвращаем базовый тип
	return base as Partial<BitrixClientDealSnapshot>;
};

/**
 * Сравнивает snapshot для воронки 12
 */
const isSameSnapshotFunnel12 = (
	a: Partial<BitrixClientDealSnapshotFunnel12> | null,
	b: BitrixClientDealSnapshotFunnel12,
): boolean => {
	if (!a) return false;
	const aCategoryId = a.categoryId ?? 12;

	// Проверяем, были ли поля responsibleMonths, lastSuccessfulCallDate и monthsWithoutPurchaseSinceResponsible в исходном snapshot
	// Обрабатываем их независимо - каждое поле проверяется отдельно
	const hasResponsibleMonths = 'responsibleMonths' in a;
	const hasLastSuccessfulCallDate = 'lastSuccessfulCallDate' in a;
	const hasMonthsWithoutPurchaseSinceResponsible = 'monthsWithoutPurchaseSinceResponsible' in a;

	// Если хотя бы одно поле отсутствует в старом snapshot, считаем snapshot разными
	// Это гарантирует, что все старые записи будут обновлены при первом запуске после добавления полей
	if (
		!hasResponsibleMonths ||
		!hasLastSuccessfulCallDate ||
		!hasMonthsWithoutPurchaseSinceResponsible
	) {
		return false;
	}

	// Если все поля есть, сравниваем их значения независимо
	// Каждое поле сравнивается отдельно, не влияя на другое
	const responsibleMonthsMatch = a.responsibleMonths === b.responsibleMonths;
	const lastSuccessfulCallDateMatch = a.lastSuccessfulCallDate === b.lastSuccessfulCallDate;
	const monthsWithoutPurchaseSinceResponsibleMatch =
		(a.monthsWithoutPurchaseSinceResponsible ?? 0) === b.monthsWithoutPurchaseSinceResponsible;

	return (
		a.dealId === b.dealId &&
		aCategoryId === b.categoryId &&
		(a.departmentValue ?? null) === b.departmentValue &&
		(a.assignedById ?? BITRIX_ASSIGNED_BY_FALLBACK_ID) === b.assignedById &&
		(a.clientTypeValue ?? null) === b.clientTypeValue &&
		(a.potential ?? 0) === b.potential &&
		(a.monthsWithSales ?? 0) === b.monthsWithSales &&
		(a.opportunity ?? 0) === b.opportunity &&
		responsibleMonthsMatch &&
		lastSuccessfulCallDateMatch &&
		monthsWithoutPurchaseSinceResponsibleMatch &&
		(a.stageId ?? null) === b.stageId
	);
};

/**
 * Сравнивает snapshot для воронки 16
 */
const isSameSnapshotFunnel16 = (
	a: Partial<BitrixClientDealSnapshotFunnel16> | null,
	b: BitrixClientDealSnapshotFunnel16,
): boolean => {
	if (!a) return false;
	const aCategoryId = a.categoryId ?? 16;

	return (
		a.dealId === b.dealId &&
		aCategoryId === b.categoryId &&
		(a.departmentValue ?? null) === b.departmentValue &&
		(a.assignedById ?? BITRIX_ASSIGNED_BY_FALLBACK_ID) === b.assignedById &&
		(a.clientTypeValue ?? null) === b.clientTypeValue &&
		(a.potential ?? 0) === b.potential &&
		(a.stageId ?? null) === b.stageId
		// НЕ сравниваем monthsWithSales и opportunity для воронки 16
	);
};

/**
 * Универсальная функция сравнения snapshot
 */
const isSameSnapshot = (
	a: Partial<BitrixClientDealSnapshot> | null,
	b: BitrixClientDealSnapshot,
): boolean => {
	if (!a) return false;

	if (b.categoryId === 12) {
		return isSameSnapshotFunnel12(a as Partial<BitrixClientDealSnapshotFunnel12>, b);
	} else if (b.categoryId === 16) {
		return isSameSnapshotFunnel16(a as Partial<BitrixClientDealSnapshotFunnel16>, b);
	}

	return false;
};

/**
 * Вычисляет различия для воронки 12
 */
const diffSnapshotFunnel12 = (
	stored: Partial<BitrixClientDealSnapshotFunnel12> | null,
	next: BitrixClientDealSnapshotFunnel12,
): string[] => {
	if (!stored) return ['no stored snapshot'];
	const diffs: string[] = [];

	const pushIf = (key: string, a: unknown, b: unknown) => {
		if (a !== b) diffs.push(`${key}: ${String(a)} -> ${String(b)}`);
	};

	const storedCategoryId = stored.categoryId ?? 12;

	pushIf('dealId', stored.dealId, next.dealId);
	pushIf('categoryId', storedCategoryId, next.categoryId);
	pushIf('departmentValue', stored.departmentValue ?? null, next.departmentValue);
	pushIf(
		'assignedById',
		stored.assignedById ?? BITRIX_ASSIGNED_BY_FALLBACK_ID,
		next.assignedById,
	);
	pushIf('clientTypeValue', stored.clientTypeValue ?? null, next.clientTypeValue);
	pushIf('potential', stored.potential ?? 0, next.potential);
	pushIf('monthsWithSales', stored.monthsWithSales ?? 0, next.monthsWithSales);
	pushIf('opportunity', stored.opportunity ?? 0, next.opportunity);
	pushIf('responsibleMonths', stored.responsibleMonths ?? 0, next.responsibleMonths);
	pushIf(
		'lastSuccessfulCallDate',
		stored.lastSuccessfulCallDate ?? null,
		next.lastSuccessfulCallDate,
	);
	pushIf(
		'monthsWithoutPurchaseSinceResponsible',
		stored.monthsWithoutPurchaseSinceResponsible ?? 0,
		next.monthsWithoutPurchaseSinceResponsible,
	);
	pushIf('stageId', stored.stageId ?? null, next.stageId);

	return diffs;
};

/**
 * Вычисляет различия для воронки 16
 */
const diffSnapshotFunnel16 = (
	stored: Partial<BitrixClientDealSnapshotFunnel16> | null,
	next: BitrixClientDealSnapshotFunnel16,
): string[] => {
	if (!stored) return ['no stored snapshot'];
	const diffs: string[] = [];

	const pushIf = (key: string, a: unknown, b: unknown) => {
		if (a !== b) diffs.push(`${key}: ${String(a)} -> ${String(b)}`);
	};

	const storedCategoryId = stored.categoryId ?? 16;

	pushIf('dealId', stored.dealId, next.dealId);
	pushIf('categoryId', storedCategoryId, next.categoryId);
	pushIf('departmentValue', stored.departmentValue ?? null, next.departmentValue);
	pushIf(
		'assignedById',
		stored.assignedById ?? BITRIX_ASSIGNED_BY_FALLBACK_ID,
		next.assignedById,
	);
	pushIf('clientTypeValue', stored.clientTypeValue ?? null, next.clientTypeValue);
	pushIf('potential', stored.potential ?? 0, next.potential);
	// НЕ отслеживаем monthsWithSales, opportunity, responsibleMonths и lastSuccessfulCallDate для воронки 16
	pushIf('stageId', stored.stageId ?? null, next.stageId);

	return diffs;
};

/**
 * Универсальная функция вычисления различий
 */
const diffSnapshot = (
	stored: Partial<BitrixClientDealSnapshot> | null,
	next: BitrixClientDealSnapshot,
): string[] => {
	if (next.categoryId === 12) {
		return diffSnapshotFunnel12(stored as Partial<BitrixClientDealSnapshotFunnel12>, next);
	} else if (next.categoryId === 16) {
		return diffSnapshotFunnel16(stored as Partial<BitrixClientDealSnapshotFunnel16>, next);
	}

	return ['unknown category'];
};

/**
 * Маппинг стадий для воронки "Постоянные клиенты" (C12)
 */
const LOYAL_CLIENTS_STAGES = {
	CURRENT_MONTH: 'C12:UC_BQSVQQ', // Купил в текущем месяце
	MONTH_1: 'C12:NEW', // 1 месяц
	MONTH_2: 'C12:PREPARATION', // 2 месяц
	MONTH_3: 'C12:PREPAYMENT_INVOIC', // 3 месяц
	MONTH_4: 'C12:EXECUTING', // 4 месяц
	MONTH_5: 'C12:FINAL_INVOICE', // 5 месяц
	MONTH_6: 'C12:UC_N09UAC', // 6 месяц
	MORE_THAN_6: 'C12:UC_1YZEGU', // Более 6 месяцев
} as const;

@Injectable()
export class BitrixLoyalClientsService {
	private readonly logger = new Logger(BitrixLoyalClientsService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
		private readonly realizationService: RealizationService,
		private readonly clientService: ClientService,
		private readonly bitrix24Config: Bitrix24Config,
	) {}

	private getClientLink(client: ClientEntity): string {
		return client.company?.id
			? `https://etsgroup.ru/admin/layout/Client?fullScreen=true&companyId=${client.company.id}`
			: '';
	}

	/**
	 * Создает задачу в Битрикс для клиента, который не покупал 3 или 6 месяцев
	 * @param client - Клиент
	 * @param months - Количество месяцев без покупок (3 или 6)
	 * @param dealId - ID сделки для привязки
	 */
	private async createTaskForInactiveClient(
		client: ClientEntity,
		months: 3 | 6,
		dealId: string,
	): Promise<void> {
		const supervisorBitrixId = this.bitrix24Config.taskSupervisorBitrixId;
		if (!supervisorBitrixId) {
			this.logger.warn(
				`[LOYAL_CLIENTS] BITRIX_TASK_SUPERVISOR_ID не настроен, задача для клиента ${client.id} не создана`,
			);
			return;
		}

		const responsibleBitrixId = client.responsible?.bitrixId;
		if (!responsibleBitrixId) {
			this.logger.warn(
				`[LOYAL_CLIENTS] У клиента ${client.id} нет bitrixId ответственного, задача не создана`,
			);
			return;
		}

		// Получаем bitrixId непосредственного руководителя
		const headUserBitrixId = client.responsible?.section?.userHead?.bitrixId;

		// Формируем список наблюдателей: постановщик + руководитель (если есть и отличается)
		const auditors: number[] = [supervisorBitrixId];
		if (headUserBitrixId && headUserBitrixId !== supervisorBitrixId) {
			auditors.push(headUserBitrixId);
		}

		const clientName = client.company?.name || `Клиент ${client.id}`;
		const title = `Клиент не покупал ${months} месяцев`;
		const description = `Клиент "${clientName}" не совершал покупок ${months} месяцев с момента назначения ответственного.`;

		try {
			const taskId = await this.bitrixService.createTask({
				title,
				responsibleId: responsibleBitrixId,
				createdBy: supervisorBitrixId,
				auditors,
				description,
				ufCrmTask: [`D_${dealId}`],
				taskControl: true, // постановщик должен принять результат после завершения
			});

			if (taskId) {
				this.logger.log(
					`[LOYAL_CLIENTS] Создана задача ${taskId} для клиента ${client.id}: "${title}"`,
				);
			} else {
				this.logger.warn(
					`[LOYAL_CLIENTS] Не удалось создать задачу для клиента ${client.id}`,
				);
			}
		} catch (error) {
			this.logger.error(
				`[LOYAL_CLIENTS] Ошибка создания задачи для клиента ${client.id}:`,
				error,
			);
		}
	}

	/**
	 * Вычисляет количество месяцев ответственности менеджера за клиента
	 * Использует календарные месяцы (как в определении стадий через getMonthsDifference)
	 *
	 * @param client - Клиент для которого вычисляется период ответственности
	 * @returns Количество календарных месяцев с момента назначения текущего ответственного
	 */
	private async calculateResponsibleMonths(client: ClientEntity): Promise<number> {
		const historyRepo = this.em.getRepository(ClientHistoryEntity) as ClientHistoryRepository;

		// Получаем историю для данного клиента и текущего ответственного
		const historyRecords = await historyRepo.filter({
			clientIds: [client.id],
			responsibleIds: [client.responsible.id],
		});

		if (historyRecords.length === 0) {
			// Если истории нет, возвращаем 0
			return 0;
		}

		// Находим самую последнюю запись назначения текущего ответственного (когда он был назначен в последний раз)
		// Записи уже отсортированы по dateCreate DESC, поэтому берем первую (самую новую)
		const latestRecord = historyRecords[0];
		const startDate = latestRecord.dateCreate;
		const now = new Date();

		// Берем начало месяца назначения (как в determineStageByCreatedAt)
		const startMonthStart = new Date(startDate.getFullYear(), startDate.getMonth(), 1);

		// Вычисляем разницу в календарных месяцах (как в определении стадий)
		const months = this.getMonthsDifference(startMonthStart, now);

		return Math.max(0, months); // Возвращаем минимум 0
	}

	/**
	 * Находит дату последнего успешного звонка для клиента
	 * Использует ClientService для получения последнего успешного звонка
	 *
	 * @param client - Клиент для поиска звонков
	 * @returns Дата последнего успешного звонка в формате YYYY-MM-DD или null
	 */
	private async findLastSuccessfulCallDate(client: ClientEntity): Promise<string | null> {
		const lastCall = await this.clientService.findLastSuccessfulCall(client.id);

		if (!lastCall || !lastCall.dateCreate) {
			return null;
		}

		// Форматируем дату в формат YYYY-MM-DD (только дата, без времени)
		const callDate = lastCall.dateCreate;
		const year = callDate.getFullYear();
		const month = String(callDate.getMonth() + 1).padStart(2, '0');
		const day = String(callDate.getDate()).padStart(2, '0');

		return `${year}-${month}-${day}`;
	}

	/**
	 * Вычисляет количество месяцев без покупок с момента назначения ответственного менеджера
	 * Считает месяцы по 30 дней, аналогично calculateResponsibleMonths
	 *
	 * @param client - Клиент для которого вычисляется период
	 * @returns Количество месяцев (по 30 дней) без покупок с момента назначения ответственного
	 */
	/**
	 * Вычисляет общее количество месяцев без покупок клиента
	 * Использует ту же логику что в determineStage (getMonthsDifference)
	 * Не отправляется в Bitrix, только сохраняется в БД
	 *
	 * @param client - Клиент для которого вычисляется период
	 * @param sales - Статистика продаж клиента (уже есть)
	 * @returns Количество месяцев без покупок
	 */
	private calculateMonthsWithoutPurchase(client: ClientEntity, sales: SaleSummary[]): number {
		const now = new Date();

		// Фильтруем продажи с суммой > 0 и сортируем по месяцам (от новых к старым)
		// Используем ту же логику что в determineStage
		const sortedSales = sales
			.filter(s => {
				if (!s.month || (s.sum ?? 0) <= 0) {
					return false;
				}
				return this.parseMonth(s.month) != null;
			})
			.sort((a, b) => {
				const dateA = this.parseMonth(a.month);
				const dateB = this.parseMonth(b.month);
				if (!dateA || !dateB) return 0;
				return dateB.getTime() - dateA.getTime();
			});

		if (sortedSales.length === 0) {
			// Если нет продаж вообще, считаем с момента создания клиента
			const createdAt = client.createdAt;
			if (createdAt) {
				const createdAtMonthStart = new Date(
					createdAt.getFullYear(),
					createdAt.getMonth(),
					1,
				);
				return this.getMonthsDifference(createdAtMonthStart, now);
			}
			return 0;
		}

		// Есть продажи - находим последний месяц с продажами
		const lastSaleMonth = this.parseMonth(sortedSales[0].month);
		if (lastSaleMonth) {
			// Вычисляем разницу в месяцах между последней продажей и текущим месяцем
			return this.getMonthsDifference(lastSaleMonth, now);
		}

		return 0;
	}

	/**
	 * Вычисляет количество месяцев без покупок с момента назначения ответственного менеджера
	 * Возвращает минимум из двух значений:
	 * - responsibleMonths (сколько месяцев менеджер ответственен)
	 * - monthsWithoutPurchase (сколько месяцев клиент не покупал вообще)
	 *
	 * @param responsibleMonths - Количество месяцев ответственности менеджера (уже вычислено)
	 * @param monthsWithoutPurchase - Количество месяцев без покупок (уже вычислено)
	 * @returns Количество месяцев без покупок с момента назначения ответственного
	 */
	private calculateMonthsWithoutPurchaseSinceResponsible(
		responsibleMonths: number,
		monthsWithoutPurchase: number,
	): number {
		// Возвращаем минимум из двух значений
		return Math.min(responsibleMonths, monthsWithoutPurchase);
	}

	/**
	 * Сохраняет snapshot в client.bitrix с учетом воронки
	 * @param client - Клиент для сохранения
	 * @param snapshot - Snapshot для сохранения
	 * @param dealId - ID сделки (может быть строкой или числом)
	 * @param dealTypeId - Опциональный dealTypeId для отслеживания истории переходов
	 */
	private saveBitrixSnapshot(
		client: ClientEntity,
		snapshot: BitrixClientDealSnapshot,
		dealId: string | number,
		dealTypeId?: string | null,
	): void {
		const base = {
			dealId: String(dealId),
			categoryId: snapshot.categoryId,
			departmentValue: snapshot.departmentValue,
			assignedById: snapshot.assignedById,
			clientTypeValue: snapshot.clientTypeValue,
			potential: snapshot.potential,
			stageId: snapshot.stageId,
			...(dealTypeId && { dealTypeId }),
		};

		if (isFunnel12(snapshot)) {
			const funnel12Snapshot = snapshot as BitrixClientDealSnapshotFunnel12;
			client.bitrix = {
				...base,
				monthsWithSales: funnel12Snapshot.monthsWithSales,
				opportunity: funnel12Snapshot.opportunity,
				responsibleMonths: funnel12Snapshot.responsibleMonths,
				lastSuccessfulCallDate: funnel12Snapshot.lastSuccessfulCallDate,
				monthsWithoutPurchaseSinceResponsible:
					funnel12Snapshot.monthsWithoutPurchaseSinceResponsible,
				monthsWithoutPurchase: funnel12Snapshot.monthsWithoutPurchase,
			};
		} else {
			client.bitrix = base;
		}
	}

	/**
	 * Определяет воронку, этап и ответственного для клиента
	 */
	private async determineFunnelAndStage(
		client: ClientEntity,
		sales: SaleSummary[],
	): Promise<{
		categoryId: 12 | 16;
		assignedById: number;
		stageId: string;
	}> {
		const bitrixId = client.responsible?.bitrixId;

		if (bitrixId === null) {
			return {
				categoryId: 16,
				assignedById: BITRIX_ASSIGNED_BY_FALLBACK_ID,
				stageId: await this.determineStageForFunnel16(client),
			};
		}

		return {
			categoryId: 12,
			assignedById: bitrixId,
			stageId: this.determineStage(client, sales),
		};
	}

	/**
	 * Основной метод обработки постоянных клиентов
	 * Обрабатывает клиентов по чанкам для предотвращения утечек памяти
	 * @param job - Job объект для логирования (опционально)
	 * @returns Статистика обработки: количество обработанных, обновленных и созданных клиентов
	 */
	@CreateRequestContext()
	async processLoyalClients(job?: Job): Promise<{
		totalProcessed: number;
		totalUpdated: number;
		totalCreated: number;
	}> {
		this.logger.log('Начало обработки постоянных клиентов');
		if (job) {
			await job.log('Начало обработки постоянных клиентов');
		}

		try {
			// 1. Получаем ВСЕХ клиентов сразу
			this.logger.log('Получение всех клиентов...');
			const allClients = await this.getAllEligibleClients();
			this.logger.log(`Всего загружено ${allClients.length} клиентов`);

			if (allClients.length === 0) {
				this.logger.log('Нет клиентов для обработки');
				return {
					totalProcessed: 0,
					totalUpdated: 0,
					totalCreated: 0,
				};
			}

			// 2. Загружаем связи для всех клиентов
			this.logger.log('Загрузка связей для всех клиентов...');
			await this.em.populate(allClients, [
				'company',
				'responsible',
				'responsible.section.userHead',
				'department',
				'clientTypeServices.typeService',
				'status',
			]);

			// 3. Получаем статистику продаж для ВСЕХ клиентов одним запросом
			this.logger.log('Получение статистики продаж для всех клиентов...');
			const allClientIds = allClients.map(c => c.id);
			const salesSummary = await this.getSalesSummary(allClientIds);
			const salesByClient = this.groupSalesByClient(salesSummary);

			// 4. Для ВСЕХ клиентов определяем воронку, этап и строим snapshot
			this.logger.log(
				'Определение воронок, этапов и построение snapshot для всех клиентов...',
			);
			const clientSnapshots: Array<{
				client: ClientEntity;
				sales: SaleSummary[];
				categoryId: number;
				assignedById: number;
				stageId: string;
				snapshot: BitrixClientDealSnapshot;
			}> = [];

			for (const client of allClients) {
				const clientSales = salesByClient.get(client.id) || [];

				// Определяем воронку, этап и ответственного
				const { categoryId, assignedById, stageId } = await this.determineFunnelAndStage(
					client,
					clientSales,
				);

				const snapshot = await this.buildDealSnapshot(
					categoryId,
					assignedById,
					stageId,
					client,
					clientSales,
				);

				clientSnapshots.push({
					client,
					sales: clientSales,
					categoryId,
					assignedById,
					stageId,
					snapshot,
				});
			}

			// 5. Разделяем клиентов на три группы
			this.logger.log('Разделение клиентов на три группы...');
			let diffLogsWritten = 0;
			let unchangedSkipped = 0;

			// ГРУППА 1: Создание новой сделки (нет dealId)
			const clientsToCreate: Array<{
				client: ClientEntity;
				stage: string;
				sales: SaleSummary[];
				snapshot: Omit<BitrixClientDealSnapshot, 'dealId'>;
			}> = [];

			// ГРУППА 2: Изменение воронки (categoryId изменился)
			const clientsToUpdateCategoryChange: Array<{
				client: ClientEntity;
				dealId: string;
				sales: SaleSummary[];
				snapshot: BitrixClientDealSnapshot;
			}> = [];

			// ГРУППА 3: Обновление данных без изменения воронки
			const clientsToUpdateData: Array<{
				client: ClientEntity;
				dealId: string;
				sales: SaleSummary[];
				snapshot: BitrixClientDealSnapshot;
			}> = [];

			for (const { client, snapshot } of clientSnapshots) {
				if (!client.bitrix?.dealId) {
					// ГРУППА 1: Нет dealId → СОЗДАНИЕ
					// Не сравниваем snapshot, просто создаем
					const clientSnapshot = clientSnapshots.find(cs => cs.client.id === client.id);
					if (clientSnapshot) {
						// Убираем dealId из snapshot для создания
						const { dealId: _, ...snapshotWithoutDealId } = snapshot;
						clientsToCreate.push({
							client,
							stage: clientSnapshot.stageId,
							sales: clientSnapshot.sales,
							snapshot: snapshotWithoutDealId as Omit<
								BitrixClientDealSnapshot,
								'dealId'
							>,
						});
					}
				} else {
					// Есть dealId - проверяем, изменилась ли воронка
					// ВАЖНО: Изменение воронки определяется через изменение responsible.bitrixId:
					// - Если responsible.bitrixId был заполнен и стал null → воронка изменилась с 12 на 16
					// - Если responsible.bitrixId был null и стал заполнен → воронка изменилась с 16 на 12
					// Это отражается в categoryId: storedCategoryId (из БД) vs snapshot.categoryId (текущий)
					const normalizedStored = normalizeStoredSnapshot(client.bitrix);
					const storedCategoryId = normalizedStored.categoryId ?? 12;
					const categoryChanged = storedCategoryId !== snapshot.categoryId;

					if (categoryChanged) {
						// ГРУППА 2: Воронка изменилась → ИЗМЕНЕНИЕ ВОРОНКИ
						// Не сравниваем snapshot, всегда обновляем
						const clientSnapshot = clientSnapshots.find(
							cs => cs.client.id === client.id,
						);
						if (clientSnapshot) {
							this.logger.log(
								`[LOYAL_CLIENTS] Воронка изменилась для клиента ${client.id}: ${storedCategoryId} → ${snapshot.categoryId}. Всегда обновляем.`,
							);
							clientsToUpdateCategoryChange.push({
								client,
								dealId: client.bitrix.dealId,
								sales: clientSnapshot.sales,
								snapshot,
							});
						}
					} else {
						// ГРУППА 3: Воронка не изменилась → ОБНОВЛЕНИЕ ДАННЫХ
						// Сравниваем snapshot только для этой группы
						if (!isSameSnapshot(normalizedStored, snapshot)) {
							if (diffLogsWritten < MAX_DIFF_LOGS_PER_BATCH) {
								const diffs = diffSnapshot(normalizedStored, snapshot);
								const msg = `[LOYAL_CLIENTS][UPDATE] clientId=${client.id} dealId=${client.bitrix.dealId} diffs=${diffs.join(
									'; ',
								)}`;
								this.logger.log(msg);
								if (job) await job.log(msg);
								diffLogsWritten++;
							}

							const clientSnapshot = clientSnapshots.find(
								cs => cs.client.id === client.id,
							);
							if (clientSnapshot) {
								clientsToUpdateData.push({
									client,
									dealId: client.bitrix.dealId,
									sales: clientSnapshot.sales,
									snapshot,
								});
							}
						} else {
							unchangedSkipped++;
						}
					}
				}
			}

			// Выводим подробную статистику
			const logStat = async (msg: string) => {
				if (job) {
					await job.log(msg);
				} else {
					this.logger.log(msg);
				}
			};

			await logStat('='.repeat(80));
			await logStat('СТАТИСТИКА ОБРАБОТКИ КЛИЕНТОВ:');
			await logStat('='.repeat(80));
			await logStat(`Всего клиентов загружено: ${allClients.length}`);
			await logStat(`ГРУППА 1 - Создание новой сделки: ${clientsToCreate.length}`);
			await logStat(`ГРУППА 2 - Изменение воронки: ${clientsToUpdateCategoryChange.length}`);
			await logStat(`ГРУППА 3 - Обновление данных: ${clientsToUpdateData.length}`);
			await logStat(`Клиентов пропущено (без изменений): ${unchangedSkipped}`);
			await logStat(
				`Всего будет обработано: ${clientsToCreate.length + clientsToUpdateCategoryChange.length + clientsToUpdateData.length}`,
			);
			await logStat('='.repeat(80));

			// 6. Отправляем в Bitrix батчами
			let totalUpdated = 0;
			let totalCreated = 0;

			// ГРУППА 1: Создаем новые сделки
			if (clientsToCreate.length > 0) {
				this.logger.log(
					`[ГРУППА 1] Отправка ${clientsToCreate.length} сделок на создание в Bitrix...`,
				);
				totalCreated = await this.createDealsBatch(clientsToCreate);
			}

			// ГРУППА 2: Обновляем сделки с изменением воронки (всегда обновляем)
			if (clientsToUpdateCategoryChange.length > 0) {
				this.logger.log(
					`[ГРУППА 2] Отправка ${clientsToUpdateCategoryChange.length} сделок с изменением воронки в Bitrix...`,
				);
				const updatedCategoryChange = await this.updateDealsCategoryChange(
					clientsToUpdateCategoryChange,
				);
				totalUpdated += updatedCategoryChange;
			}

			// ГРУППА 3: Обновляем сделки без изменения воронки (только если изменились поля)
			if (clientsToUpdateData.length > 0) {
				this.logger.log(
					`[ГРУППА 3] Отправка ${clientsToUpdateData.length} сделок на обновление данных в Bitrix...`,
				);
				const updatedData = await this.updateDealsData(clientsToUpdateData);
				totalUpdated += updatedData;
			}

			const totalProcessed =
				clientsToCreate.length +
				clientsToUpdateCategoryChange.length +
				clientsToUpdateData.length;

			const result = {
				totalProcessed,
				totalUpdated,
				totalCreated,
			};

			this.logger.log(
				`Обработка постоянных клиентов завершена. Всего обработано: ${result.totalProcessed}, обновлено: ${result.totalUpdated}, создано: ${result.totalCreated}`,
			);

			return result;
		} catch (error) {
			this.logger.error('Ошибка при обработке постоянных клиентов:', error);
			throw error;
		}
	}

	/**
	 * Получает ВСЕХ клиентов, подходящих для обработки
	 * Загружает всех клиентов без пагинации
	 */
	private async getAllEligibleClients(): Promise<ClientEntity[]> {
		const qb = this.em
			.createQueryBuilder(ClientEntity, 'client')
			.leftJoin('client.responsible', 'responsible')
			.andWhere(
				'(responsible.bitrix_id IS NOT NULL OR client.bitrix IS NOT NULL OR (client.potential is not null AND EXISTS (SELECT 1 FROM cstmr.company_department_contractor cc WHERE cc.company_department_id = client.id)) OR (EXISTS (SELECT 1 FROM cstmr.company_department_type_service cts WHERE cts.company_department_id = client.id AND cts.company_type_service_id IS NOT NULL) AND EXISTS (SELECT 1 FROM cstmr.company_department_contractor cc WHERE cc.company_department_id = client.id)))',
			)
			.orderBy({ 'client.id': 'ASC' });

		const clients = await qb.getResult();

		// Загружаем связи
		if (clients.length > 0) {
			await this.em.populate(clients, [
				'company',
				'responsible',
				'department',
				'clientTypeServices.typeService',
			]);
		}

		return clients;
	}

	/**
	 * Получает статистику продаж за 7 месяцев (включая текущий)
	 */
	private async getSalesSummary(clientIds: number[]): Promise<SaleSummary[]> {
		const now = new Date();
		// Начало периода: 1-е число 6 месяцев назад (включая текущий = 7 месяцев)
		// Например, если сейчас декабрь, то берем с 1 июня
		const startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
		// Конец периода: сегодня
		const filter: RealizationSummaryFilterType = {
			clientIds,
			period: [startDate, now],
			groupBy: [GroupBy.CLIENT, GroupBy.MONTH],
		};

		const summaries = await this.realizationService.summary(filter);
		return summaries as SaleSummary[];
	}

	/**
	 * Группирует статистику по клиентам
	 */
	private groupSalesByClient(salesSummary: SaleSummary[]): Map<number, SaleSummary[]> {
		const map = new Map<number, SaleSummary[]>();

		for (const summary of salesSummary) {
			if (summary.clientId == null) continue;

			if (!map.has(+summary.clientId)) {
				map.set(+summary.clientId, []);
			}

			const clientSales = map.get(+summary.clientId);
			if (clientSales) {
				clientSales.push(summary);
			}
		}

		return map;
	}

	/**
	 * Преобразует строку месяца в Date объект
	 */
	private parseMonth(month: string | null | undefined): Date | null {
		if (!month) return null;
		// month может быть строкой в формате "YYYY-MM-DD" (начало месяца из date_trunc)
		const date = new Date(month);
		return isNaN(date.getTime()) ? null : date;
	}

	/**
	 * Определяет стадию на основе статистики продаж или даты создания клиента
	 */
	private determineStage(client: ClientEntity, clientSales: SaleSummary[]): string {
		const now = new Date();
		const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

		// Логируем только при необходимости (убрано для производительности)

		// Фильтруем только продажи с суммой > 0 и сортируем по месяцам (от новых к старым)
		// month из summary это строка (начало месяца из date_trunc)
		const sortedSales = clientSales
			.filter(s => {
				if (!s.month || (s.sum ?? 0) <= 0) {
					return false;
				}
				const monthDate = this.parseMonth(s.month);
				return monthDate != null;
			})
			.sort((a, b) => {
				const dateA = this.parseMonth(a.month);
				const dateB = this.parseMonth(b.month);
				if (!dateA || !dateB) return 0;
				return dateB.getTime() - dateA.getTime();
			});

		// Если нет продаж с суммой > 0, используем дату создания клиента
		if (sortedSales.length === 0) {
			return this.determineStageByCreatedAt(client, now, currentMonthStart);
		}

		const lastSale = sortedSales[0];
		const lastSaleMonth = this.parseMonth(lastSale.month);
		if (!lastSaleMonth) {
			// Если не удалось распарсить месяц последней продажи, используем дату создания
			return this.determineStageByCreatedAt(client, now, currentMonthStart);
		}

		// Проверяем текущий месяц
		// Сравниваем по году и месяцу, так как month это начало месяца (date_trunc('month', ...))
		if (
			lastSaleMonth.getFullYear() === currentMonthStart.getFullYear() &&
			lastSaleMonth.getMonth() === currentMonthStart.getMonth()
		) {
			return LOYAL_CLIENTS_STAGES.CURRENT_MONTH;
		}

		// Вычисляем разницу в месяцах между последней продажей и текущим месяцем
		const monthsDiff = this.getMonthsDifference(lastSaleMonth, now);

		if (monthsDiff === 1) {
			return LOYAL_CLIENTS_STAGES.MONTH_1;
		} else if (monthsDiff === 2) {
			return LOYAL_CLIENTS_STAGES.MONTH_2;
		} else if (monthsDiff === 3) {
			return LOYAL_CLIENTS_STAGES.MONTH_3;
		} else if (monthsDiff === 4) {
			return LOYAL_CLIENTS_STAGES.MONTH_4;
		} else if (monthsDiff === 5) {
			return LOYAL_CLIENTS_STAGES.MONTH_5;
		} else if (monthsDiff === 6) {
			return LOYAL_CLIENTS_STAGES.MONTH_6;
		} else {
			return LOYAL_CLIENTS_STAGES.MORE_THAN_6;
		}
	}

	/**
	 * Определяет стадию на основе даты создания клиента (для клиентов без продаж)
	 */
	private determineStageByCreatedAt(
		client: ClientEntity,
		now: Date,
		currentMonthStart: Date,
	): string {
		const createdAt = client.createdAt;
		if (!createdAt) {
			this.logger.warn(
				`У клиента ${client.id} нет даты создания, используем этап "более 6 месяцев"`,
			);
			return LOYAL_CLIENTS_STAGES.MORE_THAN_6;
		}

		// Начало месяца создания клиента
		const createdAtMonthStart = new Date(createdAt.getFullYear(), createdAt.getMonth(), 1);

		// Проверяем текущий месяц
		if (
			createdAtMonthStart.getFullYear() === currentMonthStart.getFullYear() &&
			createdAtMonthStart.getMonth() === currentMonthStart.getMonth()
		) {
			return LOYAL_CLIENTS_STAGES.CURRENT_MONTH;
		}

		// Вычисляем разницу в месяцах между датой создания и текущим месяцем
		const monthsDiff = this.getMonthsDifference(createdAtMonthStart, now);

		if (monthsDiff === 1) {
			return LOYAL_CLIENTS_STAGES.MONTH_1;
		} else if (monthsDiff === 2) {
			return LOYAL_CLIENTS_STAGES.MONTH_2;
		} else if (monthsDiff === 3) {
			return LOYAL_CLIENTS_STAGES.MONTH_3;
		} else if (monthsDiff === 4) {
			return LOYAL_CLIENTS_STAGES.MONTH_4;
		} else if (monthsDiff === 5) {
			return LOYAL_CLIENTS_STAGES.MONTH_5;
		} else if (monthsDiff === 6) {
			return LOYAL_CLIENTS_STAGES.MONTH_6;
		} else {
			return LOYAL_CLIENTS_STAGES.MORE_THAN_6;
		}
	}

	/**
	 * Вычисляет разницу в месяцах между двумя датами
	 * date1 - дата последней продажи (начало месяца)
	 * date2 - текущая дата
	 * Возвращает количество месяцев между ними
	 */
	private getMonthsDifference(date1: Date, date2: Date): number {
		const yearDiff = date2.getFullYear() - date1.getFullYear();
		const monthDiff = date2.getMonth() - date1.getMonth();
		return yearDiff * 12 + monthDiff;
	}

	/**
	 * Вычисляет дополнительные поля для сделки на основе статистики продаж
	 * Все расчеты основаны на календарных месяцах (не 30 дней)
	 */
	private calculateAdditionalFields(
		client: ClientEntity,
		sales: SaleSummary[],
	): Record<string, number | string> {
		const now = new Date();
		// Начало текущего календарного месяца (1-е число текущего месяца)
		const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

		// Фильтруем продажи с суммой > 0
		const validSales = sales.filter(s => {
			if (!s.month || (s.sum ?? 0) <= 0) return false;
			return this.parseMonth(s.month) != null;
		});

		// Разделяем на текущий календарный месяц и остальные
		const currentMonthSales = validSales.filter(s => {
			const saleMonth = this.parseMonth(s.month);
			if (!saleMonth) return false;
			// s.month из БД это начало месяца (date_trunc('month', ...))
			// Сравниваем по году и месяцу для точности
			return (
				saleMonth.getFullYear() === currentMonthStart.getFullYear() &&
				saleMonth.getMonth() === currentMonthStart.getMonth()
			);
		});

		const otherMonthsSales = validSales.filter(s => {
			const saleMonth = this.parseMonth(s.month);
			if (!saleMonth) return false;
			return !(
				saleMonth.getFullYear() === currentMonthStart.getFullYear() &&
				saleMonth.getMonth() === currentMonthStart.getMonth()
			);
		});

		// OPPORTUNITY - сумма продаж за текущий календарный месяц или 0
		const currentMonthSum = currentMonthSales.reduce((sum, s) => sum + (s.sum ?? 0), 0);

		// Количество календарных месяцев с продажами (кроме текущего)
		const monthsWithSales = otherMonthsSales.length;

		// Сумма продаж за 6 календарных месяцев (кроме текущего)
		// Берем последние 6 календарных месяцев: с начала месяца 6 месяцев назад до начала текущего месяца
		const sixMonthsAgoStart = new Date(now.getFullYear(), now.getMonth() - 6, 1);
		const sixMonthsSum = otherMonthsSales
			.filter(s => {
				const saleMonth = this.parseMonth(s.month);
				if (!saleMonth) return false;
				// Проверяем, что месяц попадает в диапазон [sixMonthsAgoStart, currentMonthStart)
				return saleMonth >= sixMonthsAgoStart && saleMonth < currentMonthStart;
			})
			.reduce((sum, s) => sum + (s.sum ?? 0), 0);

		// Генерируем ссылку на клиента
		const clientLink = client.company?.id
			? `https://etsgroup.ru/admin/layout/Client?fullScreen=true&companyId=${client.company.id}`
			: '';

		return {
			UF_CRM_1765267879936: client.potential ?? 0, // client.potential
			UF_CRM_1765266809503: monthsWithSales, // количество календарных месяцев с продажами (кроме текущего)
			UF_CRM_1765267921858: Math.round(sixMonthsSum), // сумма продаж за 6 календарных месяцев (кроме текущего)
			OPPORTUNITY: Math.round(currentMonthSum), // сумма продаж за текущий календарный месяц или 0
			UF_CRM_1765277709366: clientLink, // ссылка на клиента в админке
		};
	}

	/**
	 * Формирует snapshot для воронки 12
	 */
	private async buildDealSnapshotFunnel12(
		categoryId: 12,
		assignedById: number,
		stageId: string,
		client: ClientEntity,
		sales: SaleSummary[],
	): Promise<BitrixClientDealSnapshotFunnel12> {
		const additional = this.calculateAdditionalFields(client, sales);
		const departmentTitle = client.department?.title ?? null;
		const departmentValue = getBitrixDepartmentValueByTitle(departmentTitle);
		const clientTypeValue = this.getBitrixClientTypeValue(client);

		// Логируем, если не удалось определить подразделение
		if (departmentValue == null && departmentTitle != null) {
			this.logger.warn(
				`[LOYAL_CLIENTS] Не удалось определить departmentValue для clientId=${client.id}, department.title="${departmentTitle}"`,
			);
		} else if (departmentValue == null && departmentTitle == null) {
			this.logger.warn(
				`[LOYAL_CLIENTS] departmentValue=null для clientId=${client.id}, т.к. client.department=${client.department ? 'exists' : 'null'}, department.title=${departmentTitle}`,
			);
		}

		// Вычисляем количество месяцев ответственности менеджера
		const responsibleMonths = await this.calculateResponsibleMonths(client);

		// Находим дату последнего успешного звонка
		const lastSuccessfulCallDate = await this.findLastSuccessfulCallDate(client);

		// Вычисляем общее количество месяцев без покупок (не отправляется в Bitrix, только для БД)
		const monthsWithoutPurchase = this.calculateMonthsWithoutPurchase(client, sales);

		// Вычисляем количество месяцев без покупок с момента назначения ответственного (отправляется в Bitrix)
		const monthsWithoutPurchaseSinceResponsible =
			this.calculateMonthsWithoutPurchaseSinceResponsible(
				responsibleMonths,
				monthsWithoutPurchase,
			);

		return {
			dealId: client.bitrix?.dealId ?? '',
			categoryId: 12,
			departmentValue,
			assignedById,
			clientTypeValue,
			potential: Number(additional.UF_CRM_1765267879936 ?? 0),
			monthsWithSales: Number(additional.UF_CRM_1765266809503 ?? 0),
			opportunity: Number(additional.OPPORTUNITY ?? 0),
			responsibleMonths,
			lastSuccessfulCallDate,
			monthsWithoutPurchaseSinceResponsible,
			monthsWithoutPurchase,
			stageId,
		};
	}

	/**
	 * Формирует snapshot для воронки 16
	 */
	private async buildDealSnapshotFunnel16(
		categoryId: 16,
		assignedById: number,
		stageId: string,
		client: ClientEntity,
	): Promise<BitrixClientDealSnapshotFunnel16> {
		const departmentTitle = client.department?.title ?? null;
		const departmentValue = getBitrixDepartmentValueByTitle(departmentTitle);
		const clientTypeValue = this.getBitrixClientTypeValue(client);

		// Логируем, если не удалось определить подразделение
		if (departmentValue == null && departmentTitle != null) {
			this.logger.warn(
				`[LOYAL_CLIENTS] Не удалось определить departmentValue для clientId=${client.id}, department.title="${departmentTitle}"`,
			);
		} else if (departmentValue == null && departmentTitle == null) {
			this.logger.warn(
				`[LOYAL_CLIENTS] departmentValue=null для clientId=${client.id}, т.к. client.department=${client.department ? 'exists' : 'null'}, department.title=${departmentTitle}`,
			);
		}

		return {
			dealId: client.bitrix?.dealId ?? '',
			categoryId: 16,
			departmentValue,
			assignedById,
			clientTypeValue,
			potential: client.potential ?? 0,
			stageId,
			// НЕ включаем monthsWithSales, opportunity, responsibleMonths и lastSuccessfulCallDate для воронки 16
		};
	}

	/**
	 * Формирует snapshot сделки для Bitrix (универсальная функция)
	 * Воронка и этап уже определены в processLoyalClients
	 */
	private async buildDealSnapshot(
		categoryId: number,
		assignedById: number,
		stageId: string,
		client: ClientEntity,
		sales: SaleSummary[],
	): Promise<BitrixClientDealSnapshot> {
		if (categoryId === 12) {
			return await this.buildDealSnapshotFunnel12(
				categoryId as 12,
				assignedById,
				stageId,
				client,
				sales,
			);
		} else if (categoryId === 16) {
			return await this.buildDealSnapshotFunnel16(
				categoryId as 16,
				assignedById,
				stageId,
				client,
			);
		}

		throw new Error(`Unknown categoryId: ${categoryId}`);
	}

	/**
	 * Универсальная функция построения полей для сделки
	 * @param snapshot - Snapshot сделки (с dealId или без)
	 * @param clientLink - Ссылка на клиента
	 * @param includeCategoryId - Включать ли CATEGORY_ID (для создания или изменения воронки)
	 */
	private buildDealFieldsUnified(
		snapshot: BitrixClientDealSnapshot | Omit<BitrixClientDealSnapshot, 'dealId'>,
		clientLink: string,
		includeCategoryId = false,
	): BitrixDealFields {
		const baseFields: BitrixDealFields = {
			STAGE_ID: snapshot.stageId,
			ASSIGNED_BY_ID: snapshot.assignedById,
			UF_CRM_1765267879936: snapshot.potential,
			UF_CRM_1765277709366: clientLink,
		};

		if (includeCategoryId) {
			baseFields.CATEGORY_ID = snapshot.categoryId;
		}

		// Для воронки 12 добавляем monthsWithSales, opportunity, responsibleMonths, lastSuccessfulCallDate и monthsWithoutPurchaseSinceResponsible
		if (isFunnel12(snapshot as BitrixClientDealSnapshot)) {
			const funnel12Snapshot = snapshot as BitrixClientDealSnapshotFunnel12;
			baseFields.UF_CRM_1765266809503 = funnel12Snapshot.monthsWithSales;
			baseFields.OPPORTUNITY = funnel12Snapshot.opportunity;
			baseFields.UF_CRM_1768397406921 = funnel12Snapshot.responsibleMonths;
			if (funnel12Snapshot.lastSuccessfulCallDate != null) {
				baseFields.UF_CRM_1768824090700 = funnel12Snapshot.lastSuccessfulCallDate;
			}
			baseFields.UF_CRM_1769434491152 =
				funnel12Snapshot.monthsWithoutPurchaseSinceResponsible;
		}
		// Для воронки 16 эти поля не включаем

		if (snapshot.departmentValue != null) {
			baseFields[BITRIX_DEAL_DEPARTMENT_UF_FIELD] = snapshot.departmentValue;
		}

		if (snapshot.clientTypeValue != null) {
			baseFields[BITRIX_DEAL_CLIENT_TYPE_UF_FIELD] = snapshot.clientTypeValue;
		}

		return baseFields;
	}

	/**
	 * Формирует поля для обновления существующей сделки (универсальная функция)
	 * CATEGORY_ID не включается, так как его нельзя изменить у существующей сделки
	 */
	private buildDealFields(
		snapshot: BitrixClientDealSnapshot,
		clientLink: string,
	): BitrixDealFields {
		return this.buildDealFieldsUnified(snapshot, clientLink, false);
	}

	/**
	 * Формирует поля для создания новой сделки (универсальная функция)
	 * Включает CATEGORY_ID, так как он обязателен при создании
	 */
	private buildDealFieldsForCreate(
		snapshot: Omit<BitrixClientDealSnapshot, 'dealId'>,
		clientLink: string,
	): BitrixDealFields {
		return this.buildDealFieldsUnified(snapshot, clientLink, true);
	}

	/**
	 * Определяет значение UF_CRM_1766044137527 (тип клиента) для Bitrix.
	 * Возвращает число (ID значения справочника Bitrix) или null, если не надо отправлять.
	 */
	private getBitrixClientTypeValue(client: ClientEntity): number | null {
		// Клиент может быть без инициализированной коллекции, но в этом сервисе мы populate'им заранее.
		const services = client.clientTypeServices?.isInitialized()
			? client.clientTypeServices.getItems()
			: [];

		if (services.length === 0) return null;

		const ids = new Set<number>();
		for (const s of services) {
			const typeId = s.typeService?.id;
			if (typeof typeId === 'number') {
				ids.add(typeId);
			}
		}

		return getBitrixClientTypeValueFromTypeServiceIds(ids);
	}

	/**
	 * Определяет стадию для воронки 16 на основе условий клиента
	 *
	 * Логика распределения:
	 * - C16:PREPARATION - Если была продажа хоть когда-нибудь или потенциал >=100.000 (статус не разовый id 9 и тип не Спецтехника)
	 * - C16:PREPAYMENT_INVOIC - Если не подходит под первое условие, то если тип СТО или Аггрегатная
	 * - C16:UC_2NBPFU - Если не подходит под первое условие, то если тип Магазин или Автопарк
	 * - C16:EXECUTING - Только разовые клиенты (статус id = 9) И спецтехника (тип = 510)
	 * - C16:FINAL_INVOICE - Все остальные клиенты, которые не попали в первые 4 стадии
	 */
	private async determineStageForFunnel16(client: ClientEntity): Promise<string> {
		// Популируем необходимые связи
		await this.em.populate(client, [
			'clientTypeServices',
			'clientTypeServices.typeService',
			'status',
		]);

		// Получаем тип клиента
		const clientTypeValue = this.getBitrixClientTypeValue(client);
		const isSpecialTech = clientTypeValue === 510; // Спецтехника

		// Проверяем наличие продаж когда-либо
		const hasSalesEver = await this.hasClientSalesEver(client.id);

		// Получаем потенциал
		const potential = client.potential ?? 0;

		// Проверка статуса разовый (id 9)
		const isRazovyi = client.status?.id === 9;

		// Первое условие: C16:PREPARATION
		// Если была продажа хоть когда-нибудь или потенциал >=100.000 (статус не разовый id 9 и тип не Спецтехника)
		if ((hasSalesEver || potential >= 100000) && !isRazovyi && !isSpecialTech) {
			return 'C16:PREPARATION';
		}

		// Второе условие: C16:PREPAYMENT_INVOIC
		// Если тип СТО (478) или Аггрегатная (476)
		if (clientTypeValue === 478 || clientTypeValue === 476) {
			return 'C16:PREPAYMENT_INVOIC';
		}

		// Третье условие: C16:UC_2NBPFU
		// Если тип Магазин (480) или Автопарк (482)
		if (clientTypeValue === 480 || clientTypeValue === 482) {
			return 'C16:UC_2NBPFU';
		}

		// Четвертое условие: C16:EXECUTING
		// Только разовые клиенты (статус id = 9) И спецтехника (тип = 510)
		if (isRazovyi && isSpecialTech) {
			return 'C16:EXECUTING';
		}

		// Все остальные: C16:FINAL_INVOICE
		return 'C16:FINAL_INVOICE';
	}

	/**
	 * Проверяет наличие продаж у клиента когда-либо
	 */
	private async hasClientSalesEver(clientId: number): Promise<boolean> {
		// Проверяем через ClientStatDayEntity наличие записей с saleSum > 0
		// Используем raw SQL для проверки числового значения в numeric поле
		const result = await this.em
			.createQueryBuilder(ClientStatDayEntity, 'stat')
			.where(
				`stat.company_department_id = ? AND stat.sale_sum IS NOT NULL AND CAST(stat.sale_sum AS NUMERIC) > 0`,
				[clientId],
			)
			.getCount();

		return result > 0;
	}

	/**
	 * Обновляет сделки с изменением воронки (ГРУППА 2)
	 * Всегда отправляет обновление через crm.item.update батчингом
	 * @returns Количество реально обновленных и сохраненных записей
	 */
	private async updateDealsCategoryChange(
		clients: Array<{
			client: ClientEntity;
			dealId: string;
			sales: SaleSummary[];
			snapshot: BitrixClientDealSnapshot;
		}>,
	): Promise<number> {
		this.logger.log(`Обновление ${clients.length} сделок с изменением воронки батчингом`);

		if (clients.length === 0) {
			return 0;
		}

		// Создаем мапу для быстрого доступа к клиентам и snapshot по dealId
		const clientMap = new Map<
			string,
			{ client: ClientEntity; snapshot: BitrixClientDealSnapshot }
		>();
		for (const { dealId, client, snapshot } of clients) {
			clientMap.set(dealId, { client, snapshot });
		}

		let totalPersisted = 0;

		for (let i = 0; i < clients.length; i += BATCH_LIMIT) {
			const batch = clients.slice(i, i + BATCH_LIMIT);
			const dealsToUpdate = batch.map(({ dealId, client, snapshot }) => {
				const clientLink = this.getClientLink(client);
				const fields = this.buildDealFieldsForCreate(snapshot, clientLink);

				return {
					id: dealId,
					fields,
				};
			});

			const batchResult = await this.bitrixService.updateDealsViaItemBatch(dealsToUpdate);

			// Обрабатываем результаты батча и сохраняем в БД
			const clientsToPersistBatch: ClientEntity[] = [];

			for (let j = 0; j < batch.length; j++) {
				const { dealId } = batch[j];
				const success = batchResult.results[j];
				const clientSnapshot = clientMap.get(dealId);
				if (!clientSnapshot) {
					this.logger.warn(`Не найден клиент для сделки ${dealId} в clientMap`);
					continue;
				}
				const { client, snapshot } = clientSnapshot;

				if (success === true) {
					this.logger.log(
						`✓ Сделка ${dealId} обновлена через crm.item.update, категория изменена на ${snapshot.categoryId}`,
					);
					// Сохраняем успешное обновление
					// Обновляем dealTypeId в формате "старая|новая" для отслеживания истории переходов
					const previousCategoryId = client.bitrix?.categoryId ?? null;
					const newDealTypeId = previousCategoryId
						? `${previousCategoryId}|${snapshot.categoryId}`
						: String(snapshot.categoryId);

					this.saveBitrixSnapshot(client, snapshot, dealId, newDealTypeId);
					clientsToPersistBatch.push(client);
				} else {
					// Проверяем, была ли ошибка "NOT_FOUND"
					const error = batchResult.errors.get(dealId);
					if (error && isNotFoundError(error)) {
						// Если сделка не найдена - обнуляем поле bitrix
						this.logger.warn(
							`Сделка ${dealId} не найдена для клиента ${client.id}, обнуляем поле bitrix`,
						);
						client.bitrix = null;
						clientsToPersistBatch.push(client);
					}
				}
			}

			// Сохраняем результаты батча в БД
			if (clientsToPersistBatch.length > 0) {
				this.logger.log(
					`Сохраняем ${clientsToPersistBatch.length} клиентов после batch обновления через crm.item.update (пакет ${Math.floor(i / BATCH_LIMIT) + 1})`,
				);
				await this.em.persistAndFlush(clientsToPersistBatch);
				totalPersisted += clientsToPersistBatch.length;
				this.logger.log(`Успешно сохранено ${clientsToPersistBatch.length} клиентов в БД`);
			}
		}

		return totalPersisted;
	}

	/**
	 * Обновляет сделки без изменения воронки (ГРУППА 3)
	 * Использует crm.deal.update батчингом
	 * @returns Количество реально обновленных и сохраненных записей
	 */
	private async updateDealsData(
		clients: Array<{
			client: ClientEntity;
			dealId: string;
			sales: SaleSummary[];
			snapshot: BitrixClientDealSnapshot;
		}>,
	): Promise<number> {
		this.logger.log(`Обновление ${clients.length} сделок без изменения воронки`);

		if (clients.length === 0) {
			return 0;
		}

		// Создаем мапу для быстрого доступа к клиентам и snapshot по dealId
		const clientMap = new Map<
			string,
			{ client: ClientEntity; snapshot: BitrixClientDealSnapshot }
		>();
		for (const { dealId, client, snapshot } of clients) {
			clientMap.set(dealId, { client, snapshot });
		}

		let totalPersisted = 0;

		for (let i = 0; i < clients.length; i += BATCH_LIMIT) {
			const batch = clients.slice(i, i + BATCH_LIMIT);
			const dealsToUpdate = batch.map(({ dealId, client, snapshot }) => {
				const clientLink = this.getClientLink(client);
				return {
					id: dealId,
					fields: {
						...this.buildDealFields(snapshot, clientLink),
					},
				};
			});

			const batchResult = await this.bitrixService.updateDealsBatch(dealsToUpdate);

			// Обрабатываем результаты батча и сохраняем в БД
			const clientsToPersistBatch: ClientEntity[] = [];

			for (let j = 0; j < batch.length; j++) {
				const { dealId } = batch[j];
				const success = batchResult.results[j];
				const clientSnapshot = clientMap.get(dealId);
				if (!clientSnapshot) {
					this.logger.warn(`Не найден клиент для сделки ${dealId} в clientMap`);
					continue;
				}
				const { client, snapshot } = clientSnapshot;

				if (success === true) {
					// Проверяем изменение monthsWithoutPurchaseSinceResponsible для воронки 12
					// и создаем задачу если значение изменилось на 3 или 6
					if (isFunnel12(snapshot)) {
						const stored = normalizeStoredSnapshot(client.bitrix);
						const oldValue =
							(stored as Partial<BitrixClientDealSnapshotFunnel12>)
								?.monthsWithoutPurchaseSinceResponsible ?? 0;
						const newValue = snapshot.monthsWithoutPurchaseSinceResponsible;

						// Создаем задачу только если значение ИЗМЕНИЛОСЬ и стало 3 или 6
						if (oldValue !== newValue && (newValue === 3 || newValue === 6)) {
							await this.createTaskForInactiveClient(
								client,
								newValue as 3 | 6,
								dealId,
							);
						}
					}

					this.saveBitrixSnapshot(client, snapshot, dealId);
					clientsToPersistBatch.push(client);
				} else {
					// Проверяем, была ли ошибка "NOT_FOUND"
					const error = batchResult.errors.get(dealId);
					if (error && isNotFoundError(error)) {
						// Если сделка не найдена - обнуляем поле bitrix
						this.logger.warn(
							`Сделка ${dealId} не найдена для клиента ${client.id}, обнуляем поле bitrix`,
						);
						client.bitrix = null;
						clientsToPersistBatch.push(client);
					}
				}
			}

			// Сохраняем результаты батча в БД
			if (clientsToPersistBatch.length > 0) {
				this.logger.log(
					`Сохраняем ${clientsToPersistBatch.length} клиентов после batch обновления (пакет ${Math.floor(i / BATCH_LIMIT) + 1})`,
				);
				await this.em.persistAndFlush(clientsToPersistBatch);
				totalPersisted += clientsToPersistBatch.length;
				this.logger.log(`Успешно сохранено ${clientsToPersistBatch.length} клиентов в БД`);
			}
		}

		return totalPersisted;
	}

	/**
	 * Создает сделки батчингом
	 * @returns Количество реально созданных и сохраненных записей
	 */
	private async createDealsBatch(
		clients: Array<{
			client: ClientEntity;
			stage: string;
			sales: SaleSummary[];
			snapshot: Omit<BitrixClientDealSnapshot, 'dealId'>;
		}>,
	): Promise<number> {
		this.logger.log(`Создание ${clients.length} сделок батчингом`);

		if (clients.length === 0) {
			return 0;
		}

		// Загружаем связи для всех клиентов сразу
		const allClients = clients.map(c => c.client);
		await this.em.populate(allClients, [
			'company',
			'responsible',
			'department',
			'clientTypeServices.typeService',
		]);

		// Формируем массив для batch
		// Все клиенты отфильтрованы по условию (responsible.bitrix_id IS NOT NULL OR client.bitrix IS NOT NULL)
		const validClients: Array<{
			client: ClientEntity;
			stage: string;
			dealFields: BitrixDealFields;
			snapshot: Omit<BitrixClientDealSnapshot, 'dealId'>;
		}> = [];

		for (const { client, stage, snapshot } of clients) {
			const companyName =
				client.company?.name && client.department?.title
					? `${client.company.name}, ${client.department.title}`
					: client.company?.name || client.department?.title || `Клиент ${client.id}`;
			const clientLink = this.getClientLink(client);

			const dealFields: BitrixDealFields = {
				TITLE: companyName,
				...this.buildDealFieldsForCreate(snapshot, clientLink),
			};

			validClients.push({
				client,
				stage,
				snapshot,
				dealFields,
			});
		}

		if (validClients.length === 0) {
			this.logger.warn('Нет клиентов с валидными данными для создания сделок');
			return 0;
		}

		this.logger.log(
			`Подготовлено ${validClients.length} валидных клиентов для создания сделок в Bitrix`,
		);

		const dealsToCreate = validClients.map(({ dealFields }) => ({ fields: dealFields }));
		const results = await this.bitrixService.createDealsBatch(dealsToCreate);

		// Логируем детальную статистику
		const successCount = results.filter(r => r != null && r !== 0 && !isNaN(Number(r))).length;
		const failedCount = results.length - successCount;
		this.logger.log(
			`Результаты создания сделок в Bitrix: ${successCount} успешно, ${failedCount} неудачно из ${results.length} попыток`,
		);

		const clientsToPersist: ClientEntity[] = [];

		for (let i = 0; i < validClients.length; i++) {
			const { client, stage, snapshot } = validClients[i];
			const dealId = results[i];

			this.logger.debug(
				`Клиент ${client.id}: dealId=${dealId} (тип: ${typeof dealId}), stage=${stage}`,
			);

			if (isValidDealId(dealId)) {
				this.saveBitrixSnapshot(client, snapshot as BitrixClientDealSnapshot, dealId);
				clientsToPersist.push(client);
				this.logger.log(
					`Создана сделка ${dealId} для клиента ${client.id}, воронка: ${snapshot.categoryId}, стадия: ${stage}. Сохраняем в БД.`,
				);
			} else {
				this.logger.warn(
					`Не удалось создать сделку для клиента ${client.id}, результат: ${dealId}`,
				);
			}
		}

		if (clientsToPersist.length > 0) {
			this.logger.log(`Сохраняем ${clientsToPersist.length} клиентов с данными bitrix в БД`);
			await this.em.persistAndFlush(clientsToPersist);
			this.logger.log(`Успешно сохранено ${clientsToPersist.length} клиентов в БД`);
		} else {
			this.logger.warn('Нет клиентов для сохранения в БД - все сделки вернули null или 0');
		}

		return clientsToPersist.length;
	}
}
