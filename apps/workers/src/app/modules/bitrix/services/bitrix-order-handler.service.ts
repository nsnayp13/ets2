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
	closed: 'C18:UC_ISBBPG',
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
	 * Получает записи за последние 30 дней и создает/обновляет сделки в Bitrix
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
			// Получаем дату 30 дней назад
			const thirtyDaysAgo = new Date();
			thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

			await job.log(
				`[БД] Получение заказов за последние 30 дней (с ${thirtyDaysAgo.toISOString()})`,
			);

			// Получаем все заказы за последние 30 дней с populate user и contractor
			const orders = await this.em.getRepository(OrderOnecStatusEntity).find(
				{ dc: { $gte: thirtyDaysAgo } },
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

		// Определяем стадию на основе статуса
		const stageId = STATUS_TO_STAGE_MAP[order.status] || STATUS_TO_STAGE_MAP.new;

		// Определяем ответственного
		const assignedById = order.user?.bitrixId || this.DEFAULT_ASSIGNED_BY_ID;

		// Название сделки - contractor.title или номер заказа
		const dealTitle = order.contractor?.title || order.number;

		// Сумма заказа
		const opportunity = order.orderSum ? Number(order.orderSum) : 0;

		if (existingDealId) {
			// Обновляем существующую сделку
			await job.log(
				`[ОБНОВЛЕНИЕ] Заказ ${order.id} (${order.number}), сделка: ${existingDealId}, стадия: ${stageId}`,
			);

			const updateFields: Record<string, unknown> = {
				STAGE_ID: stageId,
				OPPORTUNITY: opportunity,
				ASSIGNED_BY_ID: assignedById,
				UF_CRM_1765458042: assignedById, // Поле ответственного
			};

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
				order.bitrix.stageId = stageId;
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
				`[СОЗДАНИЕ] Заказ ${order.id} (${order.number}), стадия: ${stageId}, ответственный: ${assignedById}`,
			);

			const createFields: Record<string, unknown> = {
				TITLE: dealTitle,
				CATEGORY_ID: this.FUNNEL_ID,
				STAGE_ID: stageId,
				OPPORTUNITY: opportunity,
				ASSIGNED_BY_ID: assignedById,
				UF_CRM_1765458042: assignedById, // Поле ответственного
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
				order.bitrix.stageId = stageId;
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
