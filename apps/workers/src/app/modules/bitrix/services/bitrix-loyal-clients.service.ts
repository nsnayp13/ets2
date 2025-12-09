import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	BitrixService,
	ClientEntity,
	RealizationService,
	RealizationSummaryFilterType,
} from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import { BitrixDealCategory } from '@ets/config';

interface SaleSummary {
	clientId?: number;
	month?: string; // Строка в формате "YYYY-MM-DD" из date_trunc('month', ...)
	sum?: number;
}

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
	) {}

	/**
	 * Основной метод обработки постоянных клиентов
	 * Обрабатывает клиентов батчами для снижения потребления памяти
	 */
	@CreateRequestContext()
	async processLoyalClients(): Promise<void> {
		this.logger.log('Начало обработки постоянных клиентов');

		try {
			const BATCH_SIZE = 50; // Размер батча для обработки клиентов (соответствует лимиту Bitrix API)

			// 1. Получаем все clientId одним запросом
			const allClientIds = await this.getAllEligibleClientIds();
			this.logger.log(`Найдено ${allClientIds.length} клиентов для обработки`);

			if (allClientIds.length === 0) {
				this.logger.log('Нет клиентов для обработки');
				return;
			}

			const totalBatches = Math.ceil(allClientIds.length / BATCH_SIZE);
			this.logger.log(`Будет обработано ${totalBatches} батчей по ${BATCH_SIZE} клиентов`);

			let totalProcessed = 0;
			let totalUpdated = 0;
			let totalCreated = 0;

			// 2. Обрабатываем клиентов батчами по clientId
			for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
				const startIndex = batchIndex * BATCH_SIZE;
				const endIndex = Math.min(startIndex + BATCH_SIZE, allClientIds.length);
				const batchClientIds = allClientIds.slice(startIndex, endIndex);

				this.logger.log(
					`Обработка батча ${batchIndex + 1}/${totalBatches}: ` +
						`клиенты ${startIndex + 1}-${endIndex} (${batchClientIds.length} шт.)`,
				);

				// 3. Загружаем клиентов с связями для текущего батча
				const clients = await this.getClientsByIds(batchClientIds);

				if (clients.length === 0) {
					this.logger.warn(`Не удалось загрузить клиентов для батча ${batchIndex + 1}`);
					continue;
				}

				// 4. Получаем статистику продаж для текущего батча
				const salesSummary = await this.getSalesSummary(batchClientIds);

				// 5. Группируем статистику по клиентам
				const salesByClient = this.groupSalesByClient(salesSummary);

				// 6. Разделяем клиентов на обновление и создание
				const clientsToUpdate: Array<{
					client: ClientEntity;
					stage: string;
					dealId: string;
					sales: SaleSummary[];
				}> = [];
				const clientsToCreate: Array<{
					client: ClientEntity;
					stage: string;
					sales: SaleSummary[];
				}> = [];

				for (const client of clients) {
					const clientSales = salesByClient.get(client.id) || [];
					const stage = this.determineStage(client, clientSales);

					if (client.bitrix?.dealId) {
						clientsToUpdate.push({
							client,
							stage,
							dealId: client.bitrix.dealId,
							sales: clientSales,
						});
					} else {
						clientsToCreate.push({ client, stage, sales: clientSales });
					}
				}

				// 7. Обновляем существующие сделки батчингом (отправляем одним batch запросом в Bitrix)
				if (clientsToUpdate.length > 0) {
					this.logger.log(
						`Отправка ${clientsToUpdate.length} сделок на обновление в Bitrix одним batch запросом`,
					);
					await this.updateDealsBatch(clientsToUpdate);
					totalUpdated += clientsToUpdate.length;
					this.logger.log(`✓ Обновлено ${clientsToUpdate.length} сделок в Bitrix`);
				}

				// 8. Создаем новые сделки батчингом (отправляем одним batch запросом в Bitrix)
				if (clientsToCreate.length > 0) {
					this.logger.log(
						`Отправка ${clientsToCreate.length} сделок на создание в Bitrix одним batch запросом`,
					);
					await this.createDealsBatch(clientsToCreate);
					totalCreated += clientsToCreate.length;
					this.logger.log(`✓ Создано ${clientsToCreate.length} сделок в Bitrix`);
				}

				totalProcessed += clients.length;

				// Очищаем EntityManager для освобождения памяти (удаляет все сущности из Identity Map)
				// Это критически важно для предотвращения роста потребления памяти
				this.em.clear();

				// Принудительная сборка мусора (если доступна)
				if (global.gc) {
					global.gc();
				}

				this.logger.log(
					`Батч ${batchIndex + 1}/${totalBatches} завершен: ` +
						`обработано клиентов=${clients.length}, ` +
						`всего обработано=${totalProcessed}, обновлено=${totalUpdated}, создано=${totalCreated}`,
				);

				// Небольшая задержка между батчами для работы сборщика мусора
				// Дает время освободить память перед следующим батчем
				if (batchIndex < totalBatches - 1) {
					// Не делаем задержку после последнего батча
					await new Promise(resolve => setTimeout(resolve, 100));
				}
			}

			this.logger.log(
				`Обработка постоянных клиентов завершена. Всего обработано: ${totalProcessed}, ` +
					`обновлено: ${totalUpdated}, создано: ${totalCreated}`,
			);
		} catch (error) {
			this.logger.error('Ошибка при обработке постоянных клиентов:', error);
			throw error;
		}
	}

	/**
	 * Получает все clientId клиентов, подходящих для обработки
	 * @returns Массив ID клиентов
	 */
	private async getAllEligibleClientIds(): Promise<number[]> {
		const qb = this.em.createQueryBuilder(ClientEntity, 'client');
		qb.select('client.id')
			.leftJoin('client.responsible', 'responsible')
			.where({
				'responsible.isFake': false,
				'responsible.bitrixId': { $ne: null },
			})
			.orderBy({ 'client.id': 'ASC' });

		const results = await qb.getResult();
		return results.map(r => r.id);
	}

	/**
	 * Получает клиентов по массиву ID с загрузкой связей
	 * @param clientIds - Массив ID клиентов
	 */
	private async getClientsByIds(clientIds: number[]): Promise<ClientEntity[]> {
		if (clientIds.length === 0) {
			return [];
		}

		const clients = await this.em.find(
			ClientEntity,
			{
				id: { $in: clientIds },
			},
			{
				populate: ['company', 'responsible'],
			},
		);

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
	 * Обновляет сделки батчингом
	 */
	private async updateDealsBatch(
		clients: Array<{
			client: ClientEntity;
			stage: string;
			dealId: string;
			sales: SaleSummary[];
		}>,
	): Promise<void> {
		this.logger.log(`Обновление ${clients.length} сделок батчингом`);

		if (clients.length === 0) {
			return;
		}

		const dealsToUpdate = clients.map(({ dealId, stage, client, sales }) => {
			const additionalFields = this.calculateAdditionalFields(client, sales);
			return {
				id: dealId,
				fields: {
					STAGE_ID: stage,
					...additionalFields,
				},
			};
		});

		const results = await this.bitrixService.updateDealsBatch(dealsToUpdate);

		const clientsToPersist: ClientEntity[] = [];

		for (let i = 0; i < clients.length; i++) {
			const { client, stage, dealId } = clients[i];
			const success = results[i];

			if (success === true) {
				client.bitrix = { dealId, stage };
				clientsToPersist.push(client);
				this.logger.debug(
					`Обновлена сделка ${dealId} для клиента ${client.id}, стадия: ${stage}`,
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
			this.logger.log(`✓ Успешно сохранено ${clientsToPersist.length} клиентов в БД`);
		}
	}

	/**
	 * Создает сделки батчингом
	 */
	private async createDealsBatch(
		clients: Array<{ client: ClientEntity; stage: string; sales: SaleSummary[] }>,
	): Promise<void> {
		this.logger.log(`Создание ${clients.length} сделок батчингом`);

		if (clients.length === 0) {
			return;
		}

		// Связи уже загружены в getEligibleClientsBatch, но делаем populate для гарантии
		// (после em.clear() в предыдущем батче связи могли быть потеряны)
		const allClients = clients.map(c => c.client);
		await this.em.populate(allClients, ['company', 'responsible']);

		// Фильтруем клиентов с валидными данными и формируем массив для batch
		const validClients: Array<{
			client: ClientEntity;
			stage: string;
			dealFields: any;
		}> = [];

		for (const { client, stage, sales } of clients) {
			const companyName = client.company?.name || `Клиент ${client.id}`;
			const responsibleBitrixId = client.responsible?.bitrixId;

			if (!responsibleBitrixId) {
				this.logger.warn(
					`У клиента ${client.id} нет bitrixId у ответственного, пропускаем`,
				);
				continue;
			}

			const additionalFields = this.calculateAdditionalFields(client, sales);

			validClients.push({
				client,
				stage,
				dealFields: {
					TITLE: companyName,
					CATEGORY_ID: BitrixDealCategory.LOYAL_CLIENTS,
					STAGE_ID: stage,
					ASSIGNED_BY_ID: responsibleBitrixId,
					...additionalFields,
				},
			});
		}

		if (validClients.length === 0) {
			this.logger.warn('Нет клиентов с валидными данными для создания сделок');
			return;
		}

		const dealsToCreate = validClients.map(({ dealFields }) => ({ fields: dealFields }));
		const results = await this.bitrixService.createDealsBatch(dealsToCreate);

		this.logger.log(
			`Результаты создания сделок (${results.length} результатов): ${JSON.stringify(results)}`,
		);

		const clientsToPersist: ClientEntity[] = [];

		for (let i = 0; i < validClients.length; i++) {
			const { client, stage } = validClients[i];
			const dealId = results[i];

			this.logger.debug(
				`Клиент ${client.id}: dealId=${dealId} (тип: ${typeof dealId}), stage=${stage}`,
			);

			if (dealId != null && dealId !== 0 && !isNaN(Number(dealId))) {
				client.bitrix = { dealId: String(dealId), stage };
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
	}
}
