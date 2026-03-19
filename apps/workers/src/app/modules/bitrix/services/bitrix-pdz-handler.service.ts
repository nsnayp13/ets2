import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { DashPdzEntity, BitrixService } from '@ets/service';
import { BitrixDealCategory } from '@ets/config';

/** ID ответственного в Bitrix, если у client.responsible нет bitrixId */
const PDZ_ASSIGNED_BY_FALLBACK_ID = 992;

/** Размер батча для Bitrix24 (ограничение API) — как в dash_ora_product_move */
const BATCH_LIMIT = 50;

/** Маппинг dash_pdz_status.id → стадия Bitrix воронки ПДЗ (28) */
const STATUS_ID_TO_STAGE_MAP: Record<number, string> = {
	1: 'C28:NEW', // 1 - 7 дней просрочено
	2: 'C28:PREPARATION', // 8 - 14 дней просрочено
	3: 'C28:PREPAYMENT_INVOIC', // 14 - 21 дней просрочено
	4: 'C28:EXECUTING', // Отгрузка разрешена
	5: 'C28:FINAL_INVOICE', // Суд
	6: 'C28:UC_HU1XS4', // Исполнительное производство
	7: 'C28:UC_AXCX3Y', // Погашена ПДЗ
	8: 'C28:UC_WEP4JE', // Досудебная претензия
};

/**
 * Приведение pdz к числу для сравнения и отправки в Bitrix (OPPORTUNITY).
 * В БД поле numeric может прийти как строка.
 */
function pdzToNumber(value: string | number | undefined): number {
	if (value === undefined || value === null) return 0;
	const n = typeof value === 'string' ? parseFloat(value) : Number(value);
	return Number.isFinite(n) ? n : 0;
}

function pdzRowNeedsBitrixUpdate(row: DashPdzEntity): boolean {
	const dealId = row.bitrix?.dealId;
	if (!dealId) return false;
	const statusChanged = row.bitrix?.statusId !== row.status.id;
	const pdzChanged = pdzToNumber(row.bitrix?.pdz) !== pdzToNumber(row.pdz);
	return statusChanged || pdzChanged;
}

/**
 * Сервис для обработки записей dash_pdz и создания/обновления сделок в Bitrix24 воронке 28.
 * Выборка: bitrix пусто или изменились dash_pdz_status_id / pdz (как раньше).
 * Отправка в Bitrix батчами по 50 — по аналогии с dash_ora_product_move.
 */
@Injectable()
export class BitrixPdzHandlerService {
	private readonly logger = new Logger(BitrixPdzHandlerService.name);
	private readonly FUNNEL_ID = BitrixDealCategory.PDZ;

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
	) {}

	@CreateRequestContext()
	async processPdz(job: Job): Promise<{
		totalProcessed: number;
		totalCreated: number;
		totalUpdated: number;
	}> {
		this.logger.log('Начало обработки ПДЗ из dash_pdz');
		await job.log('[НАЧАЛО] Обработка ПДЗ из dash_pdz');

		try {
			const qb = this.em
				.createQueryBuilder(DashPdzEntity, 'p')
				.leftJoinAndSelect('p.status', 's')
				.leftJoinAndSelect('p.contractor', 'ctr')
				.leftJoinAndSelect('p.companyDepartment', 'cd')
				.leftJoinAndSelect('cd.responsible', 'resp')
				.leftJoinAndSelect('cd.company', 'comp')
				.leftJoinAndSelect('cd.department', 'dept')
				.where(
					raw(
						`(p.bitrix IS NULL
							OR (p.bitrix->>'statusId')::int IS DISTINCT FROM p.dash_pdz_status_id
							OR (COALESCE((p.bitrix->>'pdz')::numeric, -1) IS DISTINCT FROM COALESCE(p.pdz::numeric, 0)))`,
					),
				)
				.orderBy({ id: 'ASC' })
				.limit(50);

			const sql = qb.getFormattedQuery();
			this.logger.debug(`[dash_pdz] SQL: ${sql}`);
			await job.log(`[SQL] ${sql}`);

			const rows = await qb.getResultList();

			await job.log(`[БД] К обработке: ${rows.length} записей (макс. 50)`);

			const toUpdate = rows.filter(r => pdzRowNeedsBitrixUpdate(r));
			const toCreate = rows.filter(r => !r.bitrix?.dealId);
			const skippedWithDeal = rows.filter(
				r => r.bitrix?.dealId && !pdzRowNeedsBitrixUpdate(r),
			);
			if (skippedWithDeal.length > 0) {
				await job.log(
					`[ПРОПУСК] Записей со сделкой без изменений по полям (проверьте данные): ${skippedWithDeal.length}`,
				);
			}

			await job.log(
				`[БАТЧ] К обновлению: ${toUpdate.length}, к созданию: ${toCreate.length}`,
			);

			let totalCreated = 0;
			let totalUpdated = 0;

			// Обновление сделок батчами по 50 (как dash_ora_product_move)
			for (let i = 0; i < toUpdate.length; i += BATCH_LIMIT) {
				const batch = toUpdate.slice(i, i + BATCH_LIMIT);
				const dealsToUpdate = batch.map(row => {
					const dealId = row.bitrix?.dealId;
					if (dealId == null) {
						throw new Error('toUpdate batch must only contain rows with bitrix.dealId');
					}
					return {
						id: dealId,
						fields: this.buildPdzUpdateFields(row),
					};
				});

				for (let k = 0; k < dealsToUpdate.length; k++) {
					await job.log(
						`[ОТПРАВКА ОБНОВЛЕНИЕ] dealId=${dealsToUpdate[k].id} pdz_id=${batch[k].id} fields=${JSON.stringify(dealsToUpdate[k].fields)}`,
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

				const toPersist: DashPdzEntity[] = [];
				for (let j = 0; j < batch.length; j++) {
					const row = batch[j];
					const dealId = row.bitrix?.dealId;
					if (dealId == null) continue;
					const success = batchResult.results[j];
					if (success === true) {
						const opportunity = pdzToNumber(row.pdz);
						if (!row.bitrix) row.bitrix = { dealId };
						row.bitrix.dealId = dealId;
						row.bitrix.statusId = row.status.id;
						row.bitrix.pdz = opportunity;
						toPersist.push(row);
						totalUpdated++;
					} else {
						const err = batchResult.errors.get(dealId);
						this.logger.error(
							`Ошибка обновления сделки ${dealId} (pdz id=${row.id}):`,
							err,
						);
						await job.log(
							`[ОШИБКА] pdz id=${row.id}, сделка ${dealId}: ${err?.message ?? 'unknown'}`,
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

			// Создание сделок батчами по 50
			for (let i = 0; i < toCreate.length; i += BATCH_LIMIT) {
				const batch = toCreate.slice(i, i + BATCH_LIMIT);
				const dealsToCreate = batch.map(row => ({
					fields: this.buildPdzCreateFields(row),
				}));

				for (let k = 0; k < dealsToCreate.length; k++) {
					await job.log(
						`[ОТПРАВКА СОЗДАНИЕ] pdz_id=${batch[k].id} fields=${JSON.stringify(dealsToCreate[k].fields)}`,
					);
				}

				const createResults = await this.bitrixService.createDealsBatch(dealsToCreate);
				await job.log(`[ОТВЕТ БИТРИКС СОЗДАНИЕ] result=${JSON.stringify(createResults)}`);

				const toPersist: DashPdzEntity[] = [];
				for (let j = 0; j < batch.length; j++) {
					const row = batch[j];
					const dealId = createResults[j];
					if (dealId != null && dealId !== 0 && !Number.isNaN(Number(dealId))) {
						const opportunity = pdzToNumber(row.pdz);
						row.bitrix = {
							dealId: String(dealId),
							statusId: row.status.id,
							pdz: opportunity,
						};
						toPersist.push(row);
						totalCreated++;
					} else {
						this.logger.error(
							`Не удалось создать сделку для pdz id=${row.id}, результат: ${dealId}`,
						);
						await job.log(
							`[ОШИБКА] Создание сделки pdz id=${row.id}: результат ${dealId}`,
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
				`Обработка ПДЗ завершена. Обработано: ${totalProcessed}, создано: ${totalCreated}, обновлено: ${totalUpdated}`,
			);

			return {
				totalProcessed,
				totalCreated,
				totalUpdated,
			};
		} catch (error) {
			this.logger.error('Критическая ошибка при обработке ПДЗ:', error);
			await job.log(`[КРИТИЧЕСКАЯ ОШИБКА] ${(error as Error).message}`);
			throw error;
		}
	}

	private buildPdzDealTitle(row: DashPdzEntity): string {
		const contractorTitle = row.contractor?.title ?? '';
		return contractorTitle;
		// const departmentTitle = row.companyDepartment?.department?.title ?? '';
		// return (
		// 	[contractorTitle, departmentTitle].filter(Boolean).join(' ') || `ПДЗ #${row.id}`
		// );
	}

	private buildPdzUpdateFields(row: DashPdzEntity): Record<string, unknown> {
		const newStageId = STATUS_ID_TO_STAGE_MAP[row.status.id] ?? STATUS_ID_TO_STAGE_MAP[1];
		const opportunity = pdzToNumber(row.pdz);
		const assignedById =
			row.companyDepartment?.responsible?.bitrixId ?? PDZ_ASSIGNED_BY_FALLBACK_ID;
		return {
			STAGE_ID: newStageId,
			OPPORTUNITY: opportunity,
			ASSIGNED_BY_ID: assignedById,
			TITLE: this.buildPdzDealTitle(row),
		};
	}

	private buildPdzCreateFields(row: DashPdzEntity): Record<string, unknown> {
		const newStageId = STATUS_ID_TO_STAGE_MAP[row.status.id] ?? STATUS_ID_TO_STAGE_MAP[1];
		const opportunity = pdzToNumber(row.pdz);
		const assignedById =
			row.companyDepartment?.responsible?.bitrixId ?? PDZ_ASSIGNED_BY_FALLBACK_ID;
		return {
			TITLE: this.buildPdzDealTitle(row),
			CATEGORY_ID: this.FUNNEL_ID,
			STAGE_ID: newStageId,
			OPPORTUNITY: opportunity,
			ASSIGNED_BY_ID: assignedById,
			BEGINDATE: new Date().toISOString().split('T')[0],
			COMMENTS: `ПДЗ. company_department_id: ${row.companyDepartment?.id ?? '-'}, дней просрочки: ${row.daysPastDue}, ОДЗ: ${row.odz}`,
		};
	}
}
