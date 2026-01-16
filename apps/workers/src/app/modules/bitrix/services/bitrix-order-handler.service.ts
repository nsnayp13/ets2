import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { OrderOnecStatusEntity, BitrixService } from '@ets/service';
import { BitrixDealCategory, BITRIX_ASSIGNED_BY_FALLBACK_ID } from '@ets/config';

/**
 * Маппинг статусов заказов на стадии Bitrix воронки ORDERS (18)
 */
const STATUS_TO_STAGE_MAP: Record<string, string> = {
	new: 'C18:NEW',
	dead: 'C18:UC_QO207Z',
	deleted: 'C18:UC_QO207Z', // deleted = dead
	closed: 'C18:UC_ISBBPG',
	ready_shipment: 'C18:UC_9FEMVN',
};

/**
 * Сервис для обработки заказов из order_onec_status и создания/обновления сделок в Bitrix24
 */
@Injectable()
export class BitrixOrderHandlerService {
	private readonly logger = new Logger(BitrixOrderHandlerService.name);
	private readonly FUNNEL_ID = BitrixDealCategory.ORDERS; // Воронка "Сделки"
	private readonly DEFAULT_ASSIGNED_BY_ID = BITRIX_ASSIGNED_BY_FALLBACK_ID; // Ответственный по умолчанию

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
	) {}

	/**
	 * Основной метод обработки заказов
	 * Получает записи с датой >= 2025-12-24 00:00:00 или те, у которых bitrix не null
	 */
	@CreateRequestContext()
	async processOrders(job: Job): Promise<{
		totalProcessed: number;
		totalCreated: number;
		totalUpdated: number;
	}> {
		this.logger.log('Начало обработки заказов из order_onec_status');
		await job.log('[НАЧАЛО] Обработка заказов из order_onec_status');

		try {
			// Дата отсечки: 2025-12-24 00:00:00
			const cutoffDate = new Date('2025-12-01T00:00:00.000Z');

			await job.log(
				`[БД] Получение заказов с датой >= ${cutoffDate.toISOString()} или с заполненным полем bitrix`,
			);

			// Получаем заказы: dc >= cutoffDate ИЛИ bitrix IS NOT NULL
			const orders = await this.em.find(
				OrderOnecStatusEntity,
				{
					$or: [{ dc: { $gte: cutoffDate } }, { bitrix: { $ne: null } }],
					contractor: { id: { $nin: [23802, 1297] } },
				},
				{
					populate: ['user', 'contractor'],
					orderBy: { dc: 'DESC' },
				},
			);

			await job.log(`[БД] Найдено заказов: ${orders.length}`);

			let totalProcessed = 0;
			let totalCreated = 0;
			let totalUpdated = 0;

			for (const order of orders) {
				try {
					const result = await this.processOrder(order, job);
					totalProcessed++;
					if (result.created) {
						totalCreated++;
					} else if (result.updated) {
						totalUpdated++;
					}
				} catch (error) {
					this.logger.error(`Ошибка обработки заказа ${order.id}:`, error);
					await job.log(`[ОШИБКА] Заказ ${order.id}: ${error.message}`);
				}
			}

			await job.log(
				`[ЗАВЕРШЕНО] Обработано: ${totalProcessed}, создано: ${totalCreated}, обновлено: ${totalUpdated}`,
			);
			this.logger.log(
				`Обработка заказов завершена. Обработано: ${totalProcessed}, создано: ${totalCreated}, обновлено: ${totalUpdated}`,
			);

			return {
				totalProcessed,
				totalCreated,
				totalUpdated,
			};
		} catch (error) {
			this.logger.error('Критическая ошибка при обработке заказов:', error);
			await job.log(`[КРИТИЧЕСКАЯ ОШИБКА] ${error.message}`);
			throw error;
		}
	}

	/**
	 * Обрабатывает один заказ: создает или обновляет сделку в Bitrix
	 */
	private async processOrder(
		order: OrderOnecStatusEntity,
		job: Job,
	): Promise<{ created: boolean; updated: boolean }> {
		const existingDealId = order.bitrix?.dealId;
		const existingStageId = order.bitrix?.stageId;

		// Определяем стадию на основе статуса
		let newStageId = STATUS_TO_STAGE_MAP[order.status] || STATUS_TO_STAGE_MAP.new;

		// Для статуса "new" проверяем дату создания: если сегодня - C18:UC_RN1T9W, иначе C18:NEW
		if (order.status === 'new') {
			const todayStr = new Date().toISOString().split('T')[0];
			const orderDateStr = order.dc.toISOString().split('T')[0];
			const isToday = orderDateStr === todayStr;
			newStageId = isToday ? 'C18:UC_RN1T9W' : 'C18:NEW';
		}

		// Определяем ответственного
		const assignedById = order.user?.bitrixId || this.DEFAULT_ASSIGNED_BY_ID;

		// Название сделки - contractor.title с номером документа или номер заказа
		const dealTitle = order.contractor?.title
			? `${order.number}, ${order.contractor.title}`
			: order.number;

		// Сумма заказа: если стадия closed, используем realization_sum, иначе order_sum
		const isClosedStage = newStageId === STATUS_TO_STAGE_MAP.closed;
		const opportunity = isClosedStage
			? order.realizationSum
				? Number(order.realizationSum)
				: 0
			: order.orderSum
				? Number(order.orderSum)
				: 0;

		if (existingDealId) {
			// Проверяем, изменился ли этап
			const stageChanged = existingStageId !== newStageId;

			if (!stageChanged) {
				// Этап не изменился - не отправляем обновление в Bitrix
				await job.log(
					`[ПРОПУСК] Заказ ${order.id} (${order.number}), сделка: ${existingDealId}, этап не изменился (${newStageId})`,
				);
				return { created: false, updated: false };
			}

			// Обновляем существующую сделку только если этап изменился
			await job.log(
				`[ОБНОВЛЕНИЕ] Заказ ${order.id} (${order.number}), сделка: ${existingDealId}, стадия изменена: ${existingStageId} -> ${newStageId}`,
			);

			const updateFields: Record<string, unknown> = {
				STAGE_ID: newStageId,
				OPPORTUNITY: opportunity,
				ASSIGNED_BY_ID: assignedById,
				UF_CRM_1765458042: assignedById, // Поле ответственного
			};

			// Если стадия C18:UC_ISBBPG, обновляем BEGINDATE из realization_dc
			const isClosedStage = newStageId === STATUS_TO_STAGE_MAP.closed;
			if (isClosedStage && order.realizationDc) {
				const beginDate = order.realizationDc.toISOString().split('T')[0];
				updateFields.BEGINDATE = beginDate;
				await job.log(
					`[BEGINDATE] Обновление BEGINDATE из realization_dc: ${beginDate} (стадия C18:UC_ISBBPG)`,
				);
			}

			// Обновляем название, если оно изменилось
			if (dealTitle) {
				updateFields.TITLE = dealTitle;
			}

			try {
				await this.bitrixService.updateDeal(existingDealId, updateFields);

				// Сохраняем обновленные данные в bitrix поле
				if (!order.bitrix) {
					order.bitrix = {};
				}
				order.bitrix.dealId = existingDealId;
				order.bitrix.stageId = newStageId;
				await this.em.persistAndFlush(order);

				await job.log(`[ОБНОВЛЕНО] ✓ Сделка ${existingDealId} обновлена`);
				return { created: false, updated: true };
			} catch (error) {
				this.logger.error(`Ошибка обновления сделки ${existingDealId}:`, error);
				await job.log(
					`[ОШИБКА] Не удалось обновить сделку ${existingDealId}: ${error.message}`,
				);
				throw error;
			}
		} else {
			// Создаем новую сделку
			await job.log(
				`[СОЗДАНИЕ] Заказ ${order.id} (${order.number}), стадия: ${newStageId}, ответственный: ${assignedById}`,
			);

			// Форматируем дату для поля BEGINDATE (формат YYYY-MM-DD)
			// Если стадия C18:UC_ISBBPG, используем realization_dc, иначе dc
			const isClosedStage = newStageId === STATUS_TO_STAGE_MAP.closed;
			const beginDate =
				isClosedStage && order.realizationDc
					? order.realizationDc.toISOString().split('T')[0]
					: order.dc.toISOString().split('T')[0];

			if (isClosedStage && order.realizationDc) {
				await job.log(
					`[BEGINDATE] Используется realization_dc: ${beginDate} (стадия C18:UC_ISBBPG)`,
				);
			}

			const createFields: Record<string, unknown> = {
				TITLE: dealTitle,
				CATEGORY_ID: this.FUNNEL_ID,
				STAGE_ID: newStageId,
				OPPORTUNITY: opportunity,
				ASSIGNED_BY_ID: assignedById,
				UF_CRM_1765458042: assignedById, // Поле ответственного
				BEGINDATE: beginDate, // Дата начала: realization_dc для C18:UC_ISBBPG, иначе dc
				COMMENTS: `Автоматически создана из заказа 1С.\nНомер заказа: ${order.number}\nДата создания: ${order.dc.toISOString()}`,
			};

			try {
				const createResult = await this.bitrixService.createDeal({ fields: createFields });

				if (!createResult?.result) {
					throw new Error('Не удалось создать сделку: результат пустой');
				}

				const dealId = String(createResult.result);

				// Сохраняем данные в bitrix поле
				if (!order.bitrix) {
					order.bitrix = {};
				}
				order.bitrix.dealId = dealId;
				order.bitrix.stageId = newStageId;
				await this.em.persistAndFlush(order);

				await job.log(`[СОЗДАНО] ✓ Сделка ${dealId} создана для заказа ${order.number}`);
				this.logger.log(`Создана сделка ${dealId} для заказа ${order.number}`);
				return { created: true, updated: false };
			} catch (error) {
				this.logger.error(`Ошибка создания сделки для заказа ${order.id}:`, error);
				await job.log(`[ОШИБКА] Не удалось создать сделку: ${error.message}`);
				throw error;
			}
		}
	}
}
