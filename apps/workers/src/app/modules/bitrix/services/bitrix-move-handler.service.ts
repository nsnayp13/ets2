import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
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
 * Обрабатываются записи, у которых bitrix пусто или изменились status_id, deadline или mark_del.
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
			// Сравнение deadline: bitrix.deadline (UTC ISO) и m.deadline (timestamptz) приводим к timestamptz
			const qb = this.em
				.createQueryBuilder(DashOraProductMoveEntity, 'm')
				.leftJoinAndSelect('m.status', 's')
				.where(
					raw(
						`(m.bitrix IS NULL
							OR (m.bitrix->>'statusId')::int IS DISTINCT FROM m.status_id
							OR (m.bitrix->>'deadline')::timestamptz IS DISTINCT FROM m.deadline
							OR COALESCE((m.bitrix->>'mark_del')::boolean, false) IS DISTINCT FROM m.mark_del
							OR COALESCE((m.bitrix->>'days_overdue')::int, 0) IS DISTINCT FROM COALESCE(m.days_overdue, 0))`,
					),
				)
				.orderBy({ documentId: 'ASC' })
				.limit(100);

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
		const existingStatusId = move.bitrix?.statusId;
		const newStageId = STATUS_ID_TO_STAGE_MAP[move.status.id] ?? STATUS_ID_TO_STAGE_MAP[1];

		const user = await this.em.findOne(UserEntity, { id: info.responsibleId });
		const assignedById = user?.bitrixId ?? this.DEFAULT_ASSIGNED_BY_ID;

		/** В названии сделки — только номер документа */
		const dealTitle = info.numberDoc;
		const opportunity = Number(info.sumDoc) || 0;

		/** Поля воронки 24: склад отправитель, склад получатель, пометка на удаление, дата завершения (CLOSEDATE), просрочка в днях */
		const funnelFields: Record<string, unknown> = {
			UF_CRM_1771571758541: info.warehouseSource ?? '',
			UF_CRM_1771571770026: info.warehouseTarget ?? '',
			UF_CRM_1771571794471: move.mark_del === true,
			UF_CRM_1772706649070: move.days_overdue ?? 0,
			...(move.deadline && {
				CLOSEDATE: move.deadline,
			}),
		};

		if (existingDealId) {
			const statusChanged = existingStatusId !== move.status.id;
			const deadlineChanged = (new Date(move.bitrix.deadline) ?? null) !== (move.deadline);
			const markDelChanged = (move.bitrix?.mark_del ?? false) !== move.mark_del;
			const daysOverdueChanged =
				(move.bitrix?.days_overdue ?? 0) !== (move.days_overdue ?? 0);

			if (!statusChanged && !deadlineChanged && !markDelChanged && !daysOverdueChanged) {
				await job.log(
					`[ПРОПУСК] document_id=${move.documentId}, сделка: ${existingDealId}, данные не изменились`,
				);
				return { created: false, updated: false };
			}

			const changeParts: string[] = [];
			if (statusChanged) changeParts.push(`статус ${existingStatusId}→${move.status.id}`);
			if (deadlineChanged) changeParts.push('deadline');
			if (markDelChanged) changeParts.push('mark_del');
			if (daysOverdueChanged) changeParts.push('days_overdue');
			await job.log(
				`[ОБНОВЛЕНИЕ] document_id=${move.documentId}, сделка: ${existingDealId}, ${changeParts.join(', ')}`,
			);

			const updateFields: Record<string, unknown> = {
				STAGE_ID: newStageId,
				OPPORTUNITY: opportunity,
				ASSIGNED_BY_ID: assignedById,
				TITLE: dealTitle,
				...funnelFields,
			};

			try {
				await this.bitrixService.updateDeal(existingDealId, updateFields);

				if (!move.bitrix) move.bitrix = { dealId: existingDealId };
				move.bitrix.dealId = existingDealId;
				move.bitrix.statusId = move.status.id;
				move.bitrix.deadline = move.deadline.toISOString();
				move.bitrix.mark_del = move.mark_del;
				move.bitrix.days_overdue = move.days_overdue ?? 0;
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

			move.bitrix = {
				dealId,
				statusId: move.status.id,
				deadline: move.deadline.toISOString(),
				mark_del: move.mark_del,
				days_overdue: move.days_overdue ?? 0,
			};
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
}
