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
} from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import {
	BITRIX_DEAL_CLIENT_TYPE_UF_FIELD,
	BITRIX_DEAL_DEPARTMENT_UF_FIELD,
	getBitrixClientTypeValueFromTypeServiceIds,
	getBitrixDepartmentValueByTitle,
	BITRIX_ASSIGNED_BY_FALLBACK_ID,
} from '@ets/config';
import { MAX_DIFF_LOGS_PER_BATCH } from '../constants/bitrix-loyal-clients.constants';
import type { BitrixClientDealSnapshot } from '../types/bitrix-loyal-clients.types';

interface SaleSummary {
	clientId?: number;
	month?: string; // Строка в формате "YYYY-MM-DD" из date_trunc('month', ...)
	sum?: number;
}

type BitrixDealFields = Record<string, string | number>;

const normalizeStoredSnapshot = (
	bitrix: ClientEntity['bitrix'],
): Partial<BitrixClientDealSnapshot> | null => {
	if (!bitrix) return null;
	return {
		dealId: bitrix.dealId,
		categoryId: bitrix.categoryId ?? null,
		departmentValue: bitrix.departmentValue ?? null,
		assignedById: bitrix.assignedById ?? BITRIX_ASSIGNED_BY_FALLBACK_ID,
		clientTypeValue: bitrix.clientTypeValue ?? null,
		potential: bitrix.potential ?? 0,
		monthsWithSales: bitrix.monthsWithSales ?? 0,
		opportunity: bitrix.opportunity ?? 0,
		stageId: bitrix.stageId ?? bitrix.stage ?? null,
	};
};

const isSameSnapshot = (
	a: Partial<BitrixClientDealSnapshot> | null,
	b: BitrixClientDealSnapshot,
): boolean => {
	if (!a) return false;
	// Если categoryId не указан в БД, считаем его как 12 по умолчанию
	const aCategoryId = a.categoryId ?? 12;
	return (
		a.dealId === b.dealId &&
		aCategoryId === b.categoryId &&
		(a.departmentValue ?? null) === b.departmentValue &&
		(a.assignedById ?? BITRIX_ASSIGNED_BY_FALLBACK_ID) === b.assignedById &&
		(a.clientTypeValue ?? null) === b.clientTypeValue &&
		(a.potential ?? 0) === b.potential &&
		(a.monthsWithSales ?? 0) === b.monthsWithSales &&
		(a.opportunity ?? 0) === b.opportunity &&
		(a.stageId ?? null) === b.stageId
	);
};

const diffSnapshot = (
	stored: Partial<BitrixClientDealSnapshot> | null,
	next: BitrixClientDealSnapshot,
): string[] => {
	if (!stored) return ['no stored snapshot'];
	const diffs: string[] = [];

	const pushIf = (key: keyof BitrixClientDealSnapshot, a: unknown, b: unknown) => {
		if (a !== b) diffs.push(`${String(key)}: ${String(a)} -> ${String(b)}`);
	};

	pushIf('dealId', stored.dealId, next.dealId);
	// Если categoryId не указан в БД, считаем его как 12 по умолчанию
	pushIf('categoryId', stored.categoryId ?? 12, next.categoryId);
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
	pushIf('stageId', stored.stageId ?? null, next.stageId);

	return diffs;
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
	private readonly CHUNK_SIZE = 500; // Размер чанка для обработки клиентов

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
		private readonly realizationService: RealizationService,
	) {}

	private getClientLink(client: ClientEntity): string {
		return client.company?.id
			? `https://etsgroup.ru/admin/layout/Client?fullScreen=true&companyId=${client.company.id}`
			: '';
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

				// САМОЕ ГЛАВНОЕ: Сначала определяем ответственного
				// ВАЖНО: BITRIX_ASSIGNED_BY_FALLBACK_ID - это идентификатор пользователя в Bitrix
				// Если в нашей БД bitrixId = null, то для Bitrix это становится assignedById = BITRIX_ASSIGNED_BY_FALLBACK_ID и воронка 16
				// Если bitrixId ≠ null → воронка 12
				const bitrixId = client.responsible?.bitrixId;

				// Определяем воронку и этап в зависимости от ответственного
				let categoryId: number;
				let stageId: string;
				let assignedById: number; // Для отправки в Bitrix

				if (bitrixId === null) {
					// Ответственный bitrixId = null (в БД) → для Bitrix assignedById = BITRIX_ASSIGNED_BY_FALLBACK_ID и воронка 16
					categoryId = 16;
					assignedById = BITRIX_ASSIGNED_BY_FALLBACK_ID; // Для Bitrix всегда BITRIX_ASSIGNED_BY_FALLBACK_ID (если null в БД, то маппим в BITRIX_ASSIGNED_BY_FALLBACK_ID)
					stageId = await this.determineStageForFunnel16(client);
				} else {
					// Ответственный bitrixId ≠ null → воронка 12
					// Этап определяется по количеству месяцев без продаж
					categoryId = 12;
					assignedById = bitrixId; // Используем реальный bitrixId из БД
					stageId = this.determineStage(client, clientSales); // Этап для воронки 12
				}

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

			// 5. Сравниваем новые значения со старыми и распределяем по группам
			this.logger.log('Сравнение snapshot и распределение по группам...');
			let unchangedSkipped = 0;
			let diffLogsWritten = 0;
			const clientsToUpdate: Array<{
				client: ClientEntity;
				dealId: string;
				sales: SaleSummary[];
				snapshot: BitrixClientDealSnapshot;
				categoryChanged?: boolean;
			}> = [];
			const clientsToCreate: Array<{
				client: ClientEntity;
				stage: string;
				sales: SaleSummary[];
				snapshot: Omit<BitrixClientDealSnapshot, 'dealId'>;
			}> = [];

			for (const { client, snapshot } of clientSnapshots) {
				if (client.bitrix?.dealId) {
					const normalizedStored = normalizeStoredSnapshot(client.bitrix);

					// Если categoryId не указан в БД, считаем его как 12 по умолчанию
					const storedCategoryId = normalizedStored.categoryId ?? 12;

					// Проверяем, изменилась ли воронка (categoryId)
					const categoryChanged = storedCategoryId !== snapshot.categoryId;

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

						if (categoryChanged) {
							// Воронка изменилась - используем crm.item.update для изменения категории
							this.logger.log(
								`[LOYAL_CLIENTS] Воронка изменилась для клиента ${client.id}: ${storedCategoryId} → ${snapshot.categoryId}. Используем crm.item.update.`,
							);
							const clientSnapshot = clientSnapshots.find(
								cs => cs.client.id === client.id,
							);
							if (clientSnapshot) {
								clientsToUpdate.push({
									client,
									dealId: client.bitrix.dealId,
									sales: clientSnapshot.sales,
									snapshot,
									categoryChanged: true, // Флаг для использования crm.item.update
								});
							}
						} else {
							// Воронка не изменилась - обновляем существующую сделку через crm.deal.update
							const clientSnapshot = clientSnapshots.find(
								cs => cs.client.id === client.id,
							);
							if (clientSnapshot) {
								clientsToUpdate.push({
									client,
									dealId: client.bitrix.dealId,
									sales: clientSnapshot.sales,
									snapshot,
									categoryChanged: false,
								});
							}
						}
					} else {
						unchangedSkipped++;
					}
				} else {
					// Нет сделки - создаем новую
					const clientSnapshot = clientSnapshots.find(cs => cs.client.id === client.id);
					if (clientSnapshot) {
						clientsToCreate.push({
							client,
							stage: clientSnapshot.stageId,
							sales: clientSnapshot.sales,
							snapshot: {
								categoryId: snapshot.categoryId,
								departmentValue: snapshot.departmentValue,
								assignedById: snapshot.assignedById,
								clientTypeValue: snapshot.clientTypeValue,
								potential: snapshot.potential,
								monthsWithSales: snapshot.monthsWithSales,
								opportunity: snapshot.opportunity,
								stageId: snapshot.stageId,
							},
						});
					}
				}
			}

			// Подсчитываем статистику по изменению воронки
			const clientsWithCategoryChange = clientsToUpdate.filter(
				c => c.categoryChanged === true,
			);
			const clientsWithoutCategoryChange = clientsToUpdate.filter(
				c => c.categoryChanged !== true,
			);

			// Выводим подробную статистику (только один раз - через job.log если есть, иначе через this.logger.log)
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
			await logStat(`Клиентов на обновление: ${clientsToUpdate.length}`);
			await logStat(
				`  └─ С изменением воронки (categoryChanged): ${clientsWithCategoryChange.length}`,
			);
			await logStat(`  └─ Без изменения воронки: ${clientsWithoutCategoryChange.length}`);
			await logStat(`Клиентов на создание: ${clientsToCreate.length}`);
			await logStat(`Клиентов пропущено (без изменений): ${unchangedSkipped}`);
			await logStat(
				`Всего будет обработано: ${clientsToUpdate.length + clientsToCreate.length}`,
			);
			await logStat('='.repeat(80));

			// 6. Отправляем в Bitrix батчами по 50
			let totalUpdated = 0;
			let totalCreated = 0;

			// Обновляем существующие сделки батчингом
			if (clientsToUpdate.length > 0) {
				this.logger.log(
					`Отправка ${clientsToUpdate.length} сделок на обновление в Bitrix...`,
				);
				totalUpdated = await this.updateDealsBatch(clientsToUpdate);
			}

			// Создаем новые сделки батчингом
			if (clientsToCreate.length > 0) {
				this.logger.log(
					`Отправка ${clientsToCreate.length} сделок на создание в Bitrix...`,
				);
				totalCreated = await this.createDealsBatch(clientsToCreate);
			}

			const totalProcessed = clientsToUpdate.length + clientsToCreate.length;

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
			.andWhere('(responsible.bitrix_id IS NOT NULL OR client.bitrix IS NOT NULL)')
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
	 * Получает клиентов, подходящих для обработки
	 * Использует Keyset Pagination (cursor-based) вместо OFFSET для эффективности
	 * @param lastProcessedId - последний обработанный ID (для пагинации)
	 * @param limit - количество клиентов для получения
	 */
	private async getEligibleClients(lastProcessedId = 0, limit?: number): Promise<ClientEntity[]> {
		const chunkSize = limit ?? this.CHUNK_SIZE;
		const qb = this.em
			.createQueryBuilder(ClientEntity, 'client')
			.leftJoin('client.responsible', 'responsible')

			.andWhere('(responsible.bitrix_id IS NULL AND client.bitrix IS NOT NULL)')
			.andWhere('client.id > ?', [lastProcessedId])
			.orderBy({ 'client.id': 'ASC' })
			.limit(chunkSize);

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
	 * Формирует snapshot сделки для Bitrix
	 * Воронка и этап уже определены в processLoyalClients
	 */
	private async buildDealSnapshot(
		categoryId: number,
		assignedById: number,
		stageId: string,
		client: ClientEntity,
		sales: SaleSummary[],
	): Promise<BitrixClientDealSnapshot> {
		const additional = this.calculateAdditionalFields(client, sales);

		const departmentTitle = client.department?.title ?? null;
		const departmentValue = getBitrixDepartmentValueByTitle(departmentTitle);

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

		const clientTypeValue = this.getBitrixClientTypeValue(client);

		return {
			dealId: client.bitrix?.dealId ?? '',
			categoryId,
			departmentValue,
			assignedById,
			clientTypeValue,
			potential: Number(additional.UF_CRM_1765267879936 ?? 0),
			monthsWithSales: Number(additional.UF_CRM_1765266809503 ?? 0),
			opportunity: Number(additional.OPPORTUNITY ?? 0),
			stageId,
		};
	}

	/**
	 * Формирует поля для обновления существующей сделки
	 * CATEGORY_ID не включается, так как его нельзя изменить у существующей сделки
	 */
	private buildDealFields(
		snapshot: BitrixClientDealSnapshot,
		clientLink: string,
	): BitrixDealFields {
		const fields: BitrixDealFields = {
			// CATEGORY_ID не включаем - его нельзя изменить у существующей сделки
			STAGE_ID: snapshot.stageId,
			ASSIGNED_BY_ID: snapshot.assignedById,
			UF_CRM_1765267879936: snapshot.potential,
			UF_CRM_1765266809503: snapshot.monthsWithSales,
			OPPORTUNITY: snapshot.opportunity,
			UF_CRM_1765277709366: clientLink,
		};

		if (snapshot.departmentValue != null) {
			fields[BITRIX_DEAL_DEPARTMENT_UF_FIELD] = snapshot.departmentValue;
		}

		if (snapshot.clientTypeValue != null) {
			fields[BITRIX_DEAL_CLIENT_TYPE_UF_FIELD] = snapshot.clientTypeValue;
		}

		return fields;
	}

	/**
	 * Формирует поля для создания новой сделки
	 * Включает CATEGORY_ID, так как он обязателен при создании
	 */
	private buildDealFieldsForCreate(
		snapshot: Omit<BitrixClientDealSnapshot, 'dealId'>,
		clientLink: string,
	): BitrixDealFields {
		const fields: BitrixDealFields = {
			CATEGORY_ID: snapshot.categoryId, // ID воронки - обязателен при создании
			STAGE_ID: snapshot.stageId,
			ASSIGNED_BY_ID: snapshot.assignedById,
			UF_CRM_1765267879936: snapshot.potential,
			UF_CRM_1765266809503: snapshot.monthsWithSales,
			OPPORTUNITY: snapshot.opportunity,
			UF_CRM_1765277709366: clientLink,
		};

		if (snapshot.departmentValue != null) {
			fields[BITRIX_DEAL_DEPARTMENT_UF_FIELD] = snapshot.departmentValue;
		}

		if (snapshot.clientTypeValue != null) {
			fields[BITRIX_DEAL_CLIENT_TYPE_UF_FIELD] = snapshot.clientTypeValue;
		}

		return fields;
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
	 * - C16:EXECUTING - Остальные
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

		// Остальные: C16:EXECUTING
		return 'C16:EXECUTING';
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
	 * Обновляет сделки батчингом
	 * Для сделок с измененной категорией использует crm.item.update
	 * Для остальных использует crm.deal.update
	 * @returns Количество реально обновленных и сохраненных записей
	 */
	private async updateDealsBatch(
		clients: Array<{
			client: ClientEntity;
			dealId: string;
			sales: SaleSummary[];
			snapshot: BitrixClientDealSnapshot;
			categoryChanged?: boolean;
		}>,
	): Promise<number> {
		this.logger.log(`Обновление ${clients.length} сделок батчингом`);

		if (clients.length === 0) {
			return 0;
		}

		// Разделяем на две группы: с измененной категорией и без
		const clientsWithCategoryChange = clients.filter(c => c.categoryChanged === true);
		const clientsWithoutCategoryChange = clients.filter(c => c.categoryChanged !== true);

		const results: Array<boolean | null> = [];
		const errorsMap = new Map<string, Error | null>(); // Мапа для хранения ошибок по dealId
		let totalPersisted = 0; // Счетчик сохраненных клиентов

		// Вспомогательная функция для проверки, является ли ошибка "NOT_FOUND"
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

		// Обновляем сделки с измененной категорией через crm.item.update
		if (clientsWithCategoryChange.length > 0) {
			this.logger.log(
				`Обновление ${clientsWithCategoryChange.length} сделок с измененной категорией через crm.item.update`,
			);
			const clientsToPersistBatch: ClientEntity[] = [];

			for (const { dealId, client, snapshot } of clientsWithCategoryChange) {
				const clientLink = this.getClientLink(client);
				const fields = this.buildDealFieldsForCreate(
					{
						categoryId: snapshot.categoryId,
						departmentValue: snapshot.departmentValue,
						assignedById: snapshot.assignedById,
						clientTypeValue: snapshot.clientTypeValue,
						potential: snapshot.potential,
						monthsWithSales: snapshot.monthsWithSales,
						opportunity: snapshot.opportunity,
						stageId: snapshot.stageId,
					},
					clientLink,
				);

				try {
					const result = await this.bitrixService.updateDealViaItem(dealId, { fields });
					results.push(result.result === true);
					errorsMap.set(dealId, null); // Нет ошибки
					if (result.result) {
						this.logger.log(
							`✓ Сделка ${dealId} обновлена через crm.item.update, категория изменена на ${snapshot.categoryId}`,
						);
						// Сохраняем успешное обновление
						client.bitrix = {
							dealId,
							categoryId: snapshot.categoryId,
							departmentValue: snapshot.departmentValue,
							assignedById: snapshot.assignedById,
							clientTypeValue: snapshot.clientTypeValue,
							potential: snapshot.potential,
							monthsWithSales: snapshot.monthsWithSales,
							opportunity: snapshot.opportunity,
							stageId: snapshot.stageId,
						};
						clientsToPersistBatch.push(client);
					}
				} catch (error) {
					this.logger.error(
						`Ошибка обновления сделки ${dealId} через crm.item.update:`,
						error,
					);
					results.push(null);
					// Сохраняем ошибку - убеждаемся, что это Error объект
					const errorObj = error instanceof Error ? error : new Error(String(error));
					errorsMap.set(dealId, errorObj);
					this.logger.debug(
						`[DEBUG] Сохранена ошибка для сделки ${dealId}: ${errorObj.message || String(errorObj)}`,
					);

					// Если ошибка NOT_FOUND - обнуляем поле bitrix
					if (isNotFoundError(errorObj)) {
						client.bitrix = null;
						clientsToPersistBatch.push(client);
					}
				}
			}

			// Сохраняем результаты батча в БД
			if (clientsToPersistBatch.length > 0) {
				this.logger.log(
					`Сохраняем ${clientsToPersistBatch.length} клиентов после обновления через crm.item.update`,
				);
				await this.em.persistAndFlush(clientsToPersistBatch);
				totalPersisted += clientsToPersistBatch.length;
				this.logger.log(`Успешно сохранено ${clientsToPersistBatch.length} клиентов в БД`);
			}
		}

		// Обновляем остальные сделки через обычный batch crm.deal.update
		// Обрабатываем батчами и сохраняем после каждого батча
		if (clientsWithoutCategoryChange.length > 0) {
			const BATCH_LIMIT = 50;

			// Создаем мапу для быстрого доступа к клиентам и snapshot по dealId
			const clientMap = new Map<
				string,
				{ client: ClientEntity; snapshot: BitrixClientDealSnapshot }
			>();
			for (const { dealId, client, snapshot } of clientsWithoutCategoryChange) {
				clientMap.set(dealId, { client, snapshot });
			}

			for (let i = 0; i < clientsWithoutCategoryChange.length; i += BATCH_LIMIT) {
				const batch = clientsWithoutCategoryChange.slice(i, i + BATCH_LIMIT);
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
				results.push(...batchResult.results);

				// Сохраняем ошибки из batch в errorsMap
				batchResult.errors.forEach((error, dealId) => {
					errorsMap.set(dealId, error);
				});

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
						client.bitrix = {
							dealId,
							categoryId: snapshot.categoryId,
							departmentValue: snapshot.departmentValue,
							assignedById: snapshot.assignedById,
							clientTypeValue: snapshot.clientTypeValue,
							potential: snapshot.potential,
							monthsWithSales: snapshot.monthsWithSales,
							opportunity: snapshot.opportunity,
							stageId: snapshot.stageId,
						};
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
					this.logger.log(
						`Успешно сохранено ${clientsToPersistBatch.length} клиентов в БД`,
					);
				}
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

			validClients.push({
				client,
				stage,
				snapshot,
				dealFields: {
					TITLE: companyName,
					...this.buildDealFieldsForCreate(snapshot, clientLink),
				},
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

			if (dealId != null && dealId !== 0 && !isNaN(Number(dealId))) {
				client.bitrix = {
					dealId: String(dealId),
					categoryId: snapshot.categoryId,
					departmentValue: snapshot.departmentValue,
					assignedById: snapshot.assignedById,
					clientTypeValue: snapshot.clientTypeValue,
					potential: snapshot.potential,
					monthsWithSales: snapshot.monthsWithSales,
					opportunity: snapshot.opportunity,
					stageId: snapshot.stageId,
				};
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
