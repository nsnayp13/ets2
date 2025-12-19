import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { Job } from 'bullmq';
import {
	BitrixService,
	ClientEntity,
	RealizationService,
	RealizationSummaryFilterType,
} from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import {
	BitrixDealCategory,
	BITRIX_DEAL_CLIENT_TYPE_UF_FIELD,
	BITRIX_DEAL_DEPARTMENT_UF_FIELD,
	getBitrixClientTypeValueFromTypeServiceIds,
	getBitrixDepartmentValueByTitle,
} from '@ets/config';
import {
	BITRIX_ASSIGNED_BY_FALLBACK_ID,
	MAX_DIFF_LOGS_PER_BATCH,
} from '../constants/bitrix-loyal-clients.constants';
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
	return (
		a.dealId === b.dealId &&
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
			let lastProcessedId = 0;
			let totalProcessed = 0;
			let totalUpdated = 0;
			let totalCreated = 0;
			let batchNumber = 0;

			while (true) {
				batchNumber++;
				// 1. Получаем клиентов порциями (Keyset Pagination - эффективнее чем OFFSET)
				const clients = await this.getEligibleClients(lastProcessedId, this.CHUNK_SIZE);

				if (clients.length === 0) {
					break;
				}

				this.logger.log(
					`Обработка чанка: ${clients.length} клиентов (начиная с id > ${lastProcessedId})`,
				);

				// 2. Получаем статистику продаж для текущего чанка
				const clientIds = clients.map(c => c.id);
				const salesSummary = await this.getSalesSummary(clientIds);

				// 3. Группируем статистику по клиентам
				const salesByClient = this.groupSalesByClient(salesSummary);

				// 4. Обрабатываем каждого клиента
				let unchangedSkipped = 0;
				let diffLogsWritten = 0;
				const clientsToUpdate: Array<{
					client: ClientEntity;
					dealId: string;
					sales: SaleSummary[];
					snapshot: BitrixClientDealSnapshot;
				}> = [];
				const clientsToCreate: Array<{
					client: ClientEntity;
					stage: string;
					sales: SaleSummary[];
					snapshot: Omit<BitrixClientDealSnapshot, 'dealId'>;
				}> = [];

				for (const client of clients) {
					const clientSales = salesByClient.get(client.id) || [];
					const stage = this.determineStage(client, clientSales);

					if (client.bitrix?.dealId) {
						const snapshot = this.buildDealSnapshot(stage, client, clientSales);
						const normalizedStored = normalizeStoredSnapshot(client.bitrix);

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
							clientsToUpdate.push({
								client,
								dealId: client.bitrix.dealId,
								sales: clientSales,
								snapshot,
							});
						} else {
							unchangedSkipped++;
						}
					} else {
						const snapshot = this.buildDealSnapshot(stage, client, clientSales);
						clientsToCreate.push({
							client,
							stage,
							sales: clientSales,
							snapshot: {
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

				// 5. Обновляем существующие сделки батчингом
				let updatedCount = 0;
				if (clientsToUpdate.length > 0) {
					updatedCount = await this.updateDealsBatch(clientsToUpdate);
					totalUpdated += updatedCount;
				}

				// 6. Создаем новые сделки батчингом
				let createdCount = 0;
				if (clientsToCreate.length > 0) {
					this.logger.log(
						`Чанк: отправляем ${clientsToCreate.length} клиентов на создание сделок`,
					);
					createdCount = await this.createDealsBatch(clientsToCreate);
					this.logger.log(
						`Чанк: реально создано и сохранено ${createdCount} из ${clientsToCreate.length} клиентов`,
					);
					totalCreated += createdCount;
				}

				// Логируем детальную статистику по батчу
				const batchLog = `Батч #${batchNumber}: Выборка=${clients.length}, На обновление=${clientsToUpdate.length}, На создание=${clientsToCreate.length}, Пропущено(без изменений)=${unchangedSkipped}, Обновлено=${updatedCount}, Создано=${createdCount}`;
				this.logger.log(batchLog);
				if (job) {
					await job.log(batchLog);
				}

				// Считаем только реально обработанных клиентов (тех, кто попал в батчи)
				totalProcessed += clientsToUpdate.length + clientsToCreate.length;

				// Запоминаем последний обработанный ID для следующей итерации
				lastProcessedId = clients[clients.length - 1].id;

				// Очищаем EntityManager после каждого чанка для освобождения памяти
				// Это удаляет все сущности из Identity Map
				this.em.clear();

				// Если получили меньше клиентов, чем размер чанка, значит это последний чанк
				if (clients.length < this.CHUNK_SIZE) {
					break;
				}
			}

			const result = {
				totalProcessed,
				totalUpdated,
				totalCreated,
			};

			this.logger.log(
				`Обработка постоянных клиентов завершена. Всего обработано: ${totalProcessed}, обновлено: ${totalUpdated}, создано: ${totalCreated}`,
			);

			return result;
		} catch (error) {
			this.logger.error('Ошибка при обработке постоянных клиентов:', error);
			throw error;
		}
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
			// .where({
			// 	'responsible.isFake': false,
			// })
			.andWhere('(responsible.bitrix_id IS NOT NULL OR client.bitrix IS NOT NULL)')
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

	private buildDealSnapshot(
		stage: string,
		client: ClientEntity,
		sales: SaleSummary[],
	): BitrixClientDealSnapshot {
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

		const assignedById = client.responsible?.bitrixId ?? BITRIX_ASSIGNED_BY_FALLBACK_ID;
		const clientTypeValue = this.getBitrixClientTypeValue(client);

		return {
			dealId: client.bitrix?.dealId ?? '',
			departmentValue,
			assignedById,
			clientTypeValue,
			potential: Number(additional.UF_CRM_1765267879936 ?? 0),
			monthsWithSales: Number(additional.UF_CRM_1765266809503 ?? 0),
			opportunity: Number(additional.OPPORTUNITY ?? 0),
			stageId: stage,
		};
	}

	private buildDealFields(
		snapshot: BitrixClientDealSnapshot,
		clientLink: string,
	): BitrixDealFields {
		const fields: BitrixDealFields = {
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
	 * Обновляет сделки батчингом
	 * @returns Количество реально обновленных и сохраненных записей
	 */
	private async updateDealsBatch(
		clients: Array<{
			client: ClientEntity;
			dealId: string;
			sales: SaleSummary[];
			snapshot: BitrixClientDealSnapshot;
		}>,
	): Promise<number> {
		this.logger.log(`Обновление ${clients.length} сделок батчингом`);

		if (clients.length === 0) {
			return 0;
		}

		const dealsToUpdate = clients.map(({ dealId, client, snapshot }) => {
			const clientLink = this.getClientLink(client);
			return {
				id: dealId,
				fields: {
					...this.buildDealFields(snapshot, clientLink),
				},
			};
		});

		const results = await this.bitrixService.updateDealsBatch(dealsToUpdate);

		const clientsToPersist: ClientEntity[] = [];

		for (let i = 0; i < clients.length; i++) {
			const { client, dealId, snapshot } = clients[i];
			const success = results[i];

			if (success === true) {
				client.bitrix = {
					dealId,
					departmentValue: snapshot.departmentValue,
					assignedById: snapshot.assignedById,
					clientTypeValue: snapshot.clientTypeValue,
					potential: snapshot.potential,
					monthsWithSales: snapshot.monthsWithSales,
					opportunity: snapshot.opportunity,
					stageId: snapshot.stageId,
				};
				clientsToPersist.push(client);
				this.logger.debug(
					`Обновлена сделка ${dealId} для клиента ${client.id}, стадия: ${snapshot.stageId}`,
				);
			} else {
				this.logger.error(
					`Ошибка обновления сделки ${dealId} для клиента ${client.id}, результат: ${success}`,
				);
			}
		}

		if (clientsToPersist.length > 0) {
			this.logger.log(
				`Сохраняем ${clientsToPersist.length} клиентов с обновленными данными bitrix в БД`,
			);
			await this.em.persistAndFlush(clientsToPersist);
			this.logger.log(
				`Успешно сохранено ${clientsToPersist.length} клиентов с обновленными данными bitrix в БД`,
			);
		}

		return clientsToPersist.length;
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
		// Все клиенты уже отфильтрованы по bitrix_id IS NOT NULL в getEligibleClients()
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
					CATEGORY_ID: BitrixDealCategory.LOYAL_CLIENTS,
					...this.buildDealFields({ ...snapshot, dealId: '' }, clientLink),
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
					`Создана сделка ${dealId} для клиента ${client.id}, стадия: ${stage}. Сохраняем в БД.`,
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
