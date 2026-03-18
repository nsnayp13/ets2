import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import type { DashOraProductMoveInfo } from '@ets/service';
import { DashOraProductMoveEntity, UserEntity, BitrixService } from '@ets/service';
import { BitrixDealCategory, BITRIX_ASSIGNED_BY_FALLBACK_ID } from '@ets/config';

/** Размер батча для Bitrix24 (ограничение API) — по аналогии с воронками 12/16 */
const BATCH_LIMIT = 50;

/** Форматирует дату для Bitrix: 'YYYY-MM-DD' (с добавлением 3 часов для корректного отображения в Bitrix) */
function formatDateForBitrix(value: Date | string | null | undefined): string | undefined {
	if (value == null) return undefined;
	const d = typeof value === 'string' ? new Date(value) : new Date(value.getTime());
	d.setHours(d.getHours() + 3);
	if (Number.isNaN(d.getTime())) return undefined;
	return d.toISOString().split('T')[0];
}

/**
 * Значение для опционального числового поля в Bitrix.
 * API игнорирует null — поле не обновляется, остаётся старое значение.
 * Чтобы очистить поле, передаём пустую строку.
 */
function bitrixOptionalNumber(value: number | null | undefined): number | string {
	if (value == null || value === 0) return '';
	return value;
}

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

			await job.log(`[БД] К обработке: ${moves.length} записей (макс. 50)`);

			const movesWithInfo = moves.filter(
				(m): m is typeof m & { info: NonNullable<typeof m.info> } => !!m.info,
			);
			const skipped = moves.length - movesWithInfo.length;
			if (skipped > 0) {
				await job.log(`[ПРОПУСК] Записей без info: ${skipped}`);
			}

			const responsibleIds = [...new Set(movesWithInfo.map(m => m.info.responsibleId))];
			const users = await this.em.find(UserEntity, { id: { $in: responsibleIds } });
			const assignedByIdMap = new Map<number, number | string>(
				users.map(u => [u.id, u.bitrixId ?? this.DEFAULT_ASSIGNED_BY_ID]),
			);

			const toUpdate = movesWithInfo.filter(m => m.bitrix?.dealId);
			const toCreate = movesWithInfo.filter(m => !m.bitrix?.dealId);

			await job.log(
				`[БАТЧ] К обновлению: ${toUpdate.length}, к созданию: ${toCreate.length}`,
			);

			let totalCreated = 0;
			let totalUpdated = 0;

			// Обновление сделок батчами по 50 (как в воронках 12/16)
			for (let i = 0; i < toUpdate.length; i += BATCH_LIMIT) {
				const batch = toUpdate.slice(i, i + BATCH_LIMIT);
				const dealsToUpdate = batch.map(move => {
					const dealId = move.bitrix?.dealId;
					if (dealId == null) {
						throw new Error(
							'toUpdate batch must only contain moves with bitrix.dealId',
						);
					}
					const assignedById =
						assignedByIdMap.get(move.info.responsibleId) ?? this.DEFAULT_ASSIGNED_BY_ID;
					return {
						id: dealId,
						fields: this.buildUpdateFields(move, assignedById),
					};
				});

				for (let k = 0; k < dealsToUpdate.length; k++) {
					await job.log(
						`[ОТПРАВКА ОБНОВЛЕНИЕ] dealId=${dealsToUpdate[k].id} document_id=${batch[k].documentId} fields=${JSON.stringify(dealsToUpdate[k].fields)}`,
					);
				}
				const batchResult = await this.bitrixService.updateDealsBatch(dealsToUpdate);
				const errorsForLog = Object.fromEntries(
					[...batchResult.errors.entries()].map(([id, err]) => [
						id,
						err?.message ?? String(err),
					]),
				);
				await job.log(
					`[ОТВЕТ БИТРИКС ОБНОВЛЕНИЕ] results=${JSON.stringify(batchResult.results)} errors=${JSON.stringify(errorsForLog)}`,
				);

				const toPersist: DashOraProductMoveEntity[] = [];
				for (let j = 0; j < batch.length; j++) {
					const move = batch[j];
					const dealId = move.bitrix?.dealId;
					if (dealId == null) continue;
					const success = batchResult.results[j];
					if (success === true) {
						move.bitrix = { dealId, dm: move.dm.toISOString() };
						toPersist.push(move);
						totalUpdated++;
					} else {
						const err = batchResult.errors.get(dealId);
						this.logger.error(
							`Ошибка обновления сделки ${dealId} (document_id=${move.documentId}):`,
							err,
						);
						await job.log(
							`[ОШИБКА] document_id=${move.documentId}, сделка ${dealId}: ${err?.message ?? 'unknown'}`,
						);
					}
				}
				if (toPersist.length > 0) {
					await this.em.persistAndFlush(toPersist);
					await job.log(
						`[ОБНОВЛЕНО] Пакет ${Math.floor(i / BATCH_LIMIT) + 1}: ${toPersist.length} сделок`,
					);
				}
			}

			// Создание сделок батчами по 50 (как в воронках 12/16)
			for (let i = 0; i < toCreate.length; i += BATCH_LIMIT) {
				const batch = toCreate.slice(i, i + BATCH_LIMIT);
				const dealsToCreate = batch.map(move => {
					const assignedById =
						assignedByIdMap.get(move.info.responsibleId) ?? this.DEFAULT_ASSIGNED_BY_ID;
					return { fields: this.buildCreateFields(move, assignedById) };
				});

				for (let k = 0; k < dealsToCreate.length; k++) {
					await job.log(
						`[ОТПРАВКА СОЗДАНИЕ] document_id=${batch[k].documentId} fields=${JSON.stringify(dealsToCreate[k].fields)}`,
					);
				}
				const createResults = await this.bitrixService.createDealsBatch(dealsToCreate);
				await job.log(`[ОТВЕТ БИТРИКС СОЗДАНИЕ] result=${JSON.stringify(createResults)}`);

				const toPersist: DashOraProductMoveEntity[] = [];
				for (let j = 0; j < batch.length; j++) {
					const move = batch[j];
					const dealId = createResults[j];
					if (dealId != null && dealId !== 0 && !Number.isNaN(Number(dealId))) {
						move.bitrix = { dealId: String(dealId), dm: move.dm.toISOString() };
						toPersist.push(move);
						totalCreated++;
					} else {
						this.logger.error(
							`Не удалось создать сделку для document_id=${move.documentId}, результат: ${dealId}`,
						);
						await job.log(
							`[ОШИБКА] Создание сделки document_id=${move.documentId}: результат ${dealId}`,
						);
					}
				}
				if (toPersist.length > 0) {
					await this.em.persistAndFlush(toPersist);
					await job.log(
						`[СОЗДАНО] Пакет ${Math.floor(i / BATCH_LIMIT) + 1}: ${toPersist.length} сделок`,
					);
				}
			}

			const totalProcessed = totalCreated + totalUpdated;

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

	/**
	 * Поля для обновления сделки воронки 24 (батчинг).
	 */
	private buildUpdateFields(
		move: DashOraProductMoveEntity & { info: NonNullable<DashOraProductMoveEntity['info']> },
		assignedById: string | number,
	): Record<string, unknown> {
		const info = move.info;
		const newStageId = STATUS_ID_TO_STAGE_MAP[move.status.id] ?? STATUS_ID_TO_STAGE_MAP[1];
		const funnelFields = this.buildFunnelFields(move, info);
		return {
			STAGE_ID: newStageId,
			OPPORTUNITY: Number(info.sumDoc) || 0,
			ASSIGNED_BY_ID: assignedById,
			TITLE: info.numberDoc,
			...funnelFields,
		};
	}

	/**
	 * Поля для создания сделки воронки 24 (батчинг).
	 */
	private buildCreateFields(
		move: DashOraProductMoveEntity & { info: NonNullable<DashOraProductMoveEntity['info']> },
		assignedById: string | number,
	): Record<string, unknown> {
		const info = move.info;
		const newStageId = STATUS_ID_TO_STAGE_MAP[move.status.id] ?? STATUS_ID_TO_STAGE_MAP[1];
		const funnelFields = this.buildFunnelFields(move, info);
		const beginDate = formatDateForBitrix(info.dateDoc) ?? formatDateForBitrix(new Date());
		return {
			TITLE: info.numberDoc,
			CATEGORY_ID: this.FUNNEL_ID,
			STAGE_ID: newStageId,
			OPPORTUNITY: Number(info.sumDoc) || 0,
			ASSIGNED_BY_ID: assignedById,
			BEGINDATE: beginDate,
			COMMENTS: `Перемещение товара.\nНомер: ${info.numberDoc}\nОт: ${info.warehouseSource}\nК: ${info.warehouseTarget}`,
			...funnelFields,
		};
	}

	/** Собирает все поля воронки 24 для отправки в Bitrix (создание/обновление сделки) */
	private buildFunnelFields(
		move: DashOraProductMoveEntity,
		info: DashOraProductMoveInfo,
	): Record<string, unknown> {
		const closedate = formatDateForBitrix(move.deadline);
		const datePlan = formatDateForBitrix(move.date_plan_deal_end);
		const dateFact = formatDateForBitrix(move.date_fact_deal_end);
		const fields: Record<string, unknown> = {
			UF_CRM_1771571758541: info.warehouseSource ?? '',
			UF_CRM_1771571770026: info.warehouseTarget ?? '',
			UF_CRM_1771571794471: move.mark_del === true,
			UF_CRM_1772706649070: bitrixOptionalNumber(
				move.days_overdue != null && move.days_overdue !== 0 ? move.days_overdue : null,
			),
			...(closedate && { CLOSEDATE: closedate }),
			...(move.description != null &&
				move.description !== '' && { COMMENTS: move.description }),
			...(datePlan && { UF_CRM_1773139902857: datePlan }),
			...(dateFact && { UF_CRM_1773139933680: dateFact }),
			UF_CRM_1773139957912: bitrixOptionalNumber(move.deviant_days_request),
			UF_CRM_1773139975984: bitrixOptionalNumber(move.deviant_days_picking_source),
			UF_CRM_1773140045481: bitrixOptionalNumber(move.deviant_days_transit),
			UF_CRM_1773140065696: bitrixOptionalNumber(move.deviant_days_acceptance_target),
			UF_CRM_1773140107385: bitrixOptionalNumber(move.deviant_days_sending_to_tk),
			UF_CRM_1773140126648: bitrixOptionalNumber(move.deviant_days_received_at_warehouse),
			UF_CRM_1773140856017: bitrixOptionalNumber(move.deviant_days),
		};
		return fields;
	}
}
