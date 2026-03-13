import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import type { DashOraProductMoveInfo } from '@ets/service';
import { DashOraProductMoveEntity, UserEntity, BitrixService } from '@ets/service';
import { BitrixDealCategory, BITRIX_ASSIGNED_BY_FALLBACK_ID } from '@ets/config';

/** Маппинг status.id (dash_ora_product_move_status) → стадия Bitrix воронки MOVES (24) */
const STATUS_ID_TO_STAGE_MAP: Record<number, string> = {
	1: 'C24:NEW', // Заявка на перемещение
	2: 'C24:PREPARATION', // Сборка на складе-отправителя
	3: 'C24:UC_CRMJCJ', // Транспортировка
	4: 'C24:PREPAYMENT_INVOIC', // Приемка на складе-получателя
	5: 'C24:EXECUTING', // В продаже до 30 дней
	6: 'C24:FINAL_INVOICE', // В продаже от 30 до 60 дней
	7: 'C24:UC_D4NWLU', // Архив в продаже выше 60 дней
	8: 'C24:UC_CJUUUK', // Отправка в ТК
	9: 'C24:UC_7Y37C2', // Получен на склад (от ТК)
};

/**
 * Сервис для обработки записей dash_ora_product_move и создания/обновления сделок в Bitrix24 воронке 24.
 * Выборка: bitrix IS NULL либо bitrix.dm < entity.dm (запись изменилась после последней синхронизации).
 * В bitrix хранятся только dealId и dm.
 */
@Injectable()
export class BitrixMoveHandlerService {
	private readonly logger = new Logger(BitrixMoveHandlerService.name);
	private readonly FUNNEL_ID = BitrixDealCategory.MOVES;
	private readonly DEFAULT_ASSIGNED_BY_ID = BITRIX_ASSIGNED_BY_FALLBACK_ID;

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
	) {}

	@CreateRequestContext()
	async processMoves(job: Job): Promise<{
		totalProcessed: number;
		totalCreated: number;
		totalUpdated: number;
	}> {
		this.logger.log('Начало обработки перемещений из dash_ora_product_move');
		await job.log('[НАЧАЛО] Обработка перемещений из dash_ora_product_move');

		try {
			// Выборка: нет синхронизации (bitrix IS NULL) либо запись изменилась (bitrix.dm < entity.dm).
			// date_trunc до миллисекунд, т.к. bitrix.dm пишем через toISOString() (только мс), а m.dm в БД — с микросекундами.
			const qb = this.em
				.createQueryBuilder(DashOraProductMoveEntity, 'm')
				.leftJoinAndSelect('m.status', 's')
				.where(
					raw(
						`(m.bitrix IS NULL OR (m.bitrix->>'dm')::timestamptz < date_trunc('millisecond', m.dm))`,
					),
				)
				.orderBy({ documentId: 'DESC' })
				.limit(50);

			const sql = qb.getFormattedQuery();
			this.logger.debug(`[dash_ora_product_move] SQL: ${sql}`);
			await job.log(`[SQL] ${sql}`);

			const moves = await qb.getResultList();

			await job.log(`[БД] К обработке: ${moves.length} записей (макс. 100)`);

			let totalProcessed = 0;
			let totalCreated = 0;
			let totalUpdated = 0;

			for (const move of moves) {
				try {
					const result = await this.processMove(move, job);
					totalProcessed++;
					if (result.created) totalCreated++;
					else if (result.updated) totalUpdated++;
				} catch (error) {
					this.logger.error(
						`Ошибка обработки перемещения document_id=${move.documentId}:`,
						error,
					);
					await job.log(
						`[ОШИБКА] document_id=${move.documentId}: ${(error as Error).message}`,
					);
				}
			}

			await job.log(
				`[ЗАВЕРШЕНО] Обработано: ${totalProcessed}, создано: ${totalCreated}, обновлено: ${totalUpdated}`,
			);
			this.logger.log(
				`Обработка перемещений завершена. Обработано: ${totalProcessed}, создано: ${totalCreated}, обновлено: ${totalUpdated}`,
			);

			return {
				totalProcessed,
				totalCreated,
				totalUpdated,
			};
		} catch (error) {
			this.logger.error('Критическая ошибка при обработке перемещений:', error);
			await job.log(`[КРИТИЧЕСКАЯ ОШИБКА] ${(error as Error).message}`);
			throw error;
		}
	}

	private async processMove(
		move: DashOraProductMoveEntity,
		job: Job,
	): Promise<{ created: boolean; updated: boolean }> {
		const info = move.info;
		if (!info) {
			await job.log(`[ПРОПУСК] document_id=${move.documentId}: нет данных info`);
			return { created: false, updated: false };
		}

		const existingDealId = move.bitrix?.dealId;
		const newStageId = STATUS_ID_TO_STAGE_MAP[move.status.id] ?? STATUS_ID_TO_STAGE_MAP[1];

		const user = await this.em.findOne(UserEntity, { id: info.responsibleId });
		const assignedById = user?.bitrixId ?? this.DEFAULT_ASSIGNED_BY_ID;

		/** В названии сделки — только номер документа */
		const dealTitle = info.numberDoc;
		const opportunity = Number(info.sumDoc) || 0;

		/** Все поля воронки 24 для создания/обновления сделки */
		const funnelFields = this.buildFunnelFields(move, info);

		if (existingDealId) {
			await job.log(`[ОБНОВЛЕНИЕ] document_id=${move.documentId}, сделка: ${existingDealId}`);

			const updateFields: Record<string, unknown> = {
				STAGE_ID: newStageId,
				OPPORTUNITY: opportunity,
				ASSIGNED_BY_ID: assignedById,
				TITLE: dealTitle,
				...funnelFields,
			};

			try {
				await this.bitrixService.updateDeal(existingDealId, updateFields);

				move.bitrix = { dealId: existingDealId, dm: move.dm.toISOString() };
				await this.em.persistAndFlush(move);

				await job.log(`[ОБНОВЛЕНО] ✓ Сделка ${existingDealId}`);
				return { created: false, updated: true };
			} catch (error) {
				this.logger.error(`Ошибка обновления сделки ${existingDealId}:`, error);
				await job.log(
					`[ОШИБКА] Не удалось обновить сделку ${existingDealId}: ${(error as Error).message}`,
				);
				throw error;
			}
		}

		await job.log(
			`[СОЗДАНИЕ] document_id=${move.documentId}, стадия: ${newStageId}, ответственный: ${assignedById}`,
		);

		const beginDate = info.dateDoc
			? new Date(info.dateDoc).toISOString().split('T')[0]
			: new Date().toISOString().split('T')[0];

		const createFields: Record<string, unknown> = {
			TITLE: dealTitle,
			CATEGORY_ID: this.FUNNEL_ID,
			STAGE_ID: newStageId,
			OPPORTUNITY: opportunity,
			ASSIGNED_BY_ID: assignedById,
			BEGINDATE: beginDate,
			COMMENTS: `Перемещение товара.\nНомер: ${info.numberDoc}\nОт: ${info.warehouseSource}\nК: ${info.warehouseTarget}`,
			...funnelFields,
		};

		try {
			const createResult = await this.bitrixService.createDeal({
				fields: createFields,
			});

			if (!createResult?.result) {
				throw new Error('Не удалось создать сделку: результат пустой');
			}

			const dealId = String(createResult.result);

			move.bitrix = { dealId, dm: move.dm.toISOString() };
			await this.em.persistAndFlush(move);

			await job.log(`[СОЗДАНО] ✓ Сделка ${dealId} для ${info.numberDoc}`);
			this.logger.log(`Создана сделка ${dealId} для перемещения ${info.numberDoc}`);
			return { created: true, updated: false };
		} catch (error) {
			this.logger.error(`Ошибка создания сделки для document_id=${move.documentId}:`, error);
			await job.log(`[ОШИБКА] Не удалось создать сделку: ${(error as Error).message}`);
			throw error;
		}
	}

	/** Собирает все поля воронки 24 для отправки в Bitrix (создание/обновление сделки) */
	private buildFunnelFields(
		move: DashOraProductMoveEntity,
		info: DashOraProductMoveInfo,
	): Record<string, unknown> {
		const fields: Record<string, unknown> = {
			UF_CRM_1771571758541: info.warehouseSource ?? '',
			UF_CRM_1771571770026: info.warehouseTarget ?? '',
			UF_CRM_1771571794471: move.mark_del === true,
			...(move.days_overdue != null && move.days_overdue !== 0 && {
				UF_CRM_1772706649070: move.days_overdue,
			}),
			...(move.deadline && { CLOSEDATE: move.deadline }),
			...(move.description != null && move.description !== '' && { COMMENTS: move.description }),
			...(move.date_plan_deal_end != null && {
				UF_CRM_1773139902857: move.date_plan_deal_end,
			}),
			...(move.date_fact_deal_end != null && {
				UF_CRM_1773139933680: move.date_fact_deal_end,
			}),
			UF_CRM_1773139957912:
				move.deviant_days_request != null && move.deviant_days_request !== 0
					? move.deviant_days_request
					: null,
			UF_CRM_1773139975984:
				move.deviant_days_picking_source != null && move.deviant_days_picking_source !== 0
					? move.deviant_days_picking_source
					: null,
			UF_CRM_1773140045481:
				move.deviant_days_transit != null && move.deviant_days_transit !== 0
					? move.deviant_days_transit
					: null,
			UF_CRM_1773140065696:
				move.deviant_days_acceptance_target != null && move.deviant_days_acceptance_target !== 0
					? move.deviant_days_acceptance_target
					: null,
			UF_CRM_1773140107385:
				move.deviant_days_sending_to_tk != null && move.deviant_days_sending_to_tk !== 0
					? move.deviant_days_sending_to_tk
					: null,
			UF_CRM_1773140126648:
				move.deviant_days_received_at_warehouse != null &&
				move.deviant_days_received_at_warehouse !== 0
					? move.deviant_days_received_at_warehouse
					: null,
			UF_CRM_1773140856017:
				move.deviant_days != null && move.deviant_days !== 0 ? move.deviant_days : null,
		};
		return fields;
	}
}
