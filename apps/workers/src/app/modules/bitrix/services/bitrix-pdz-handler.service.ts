import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { DashPdzEntity, BitrixService } from '@ets/service';
import { BitrixDealCategory } from '@ets/config';

/** ID ответственного в Bitrix, если у client.responsible нет bitrixId */
const PDZ_ASSIGNED_BY_FALLBACK_ID = 992;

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

/**
 * Сервис для обработки записей dash_pdz и создания/обновления сделок в Bitrix24 воронке 28.
 * Обрабатываются только записи, у которых bitrix пусто или изменились dash_pdz_status_id или pdz.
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
			const rows = await this.em
				.createQueryBuilder(DashPdzEntity, 'p')
				.leftJoinAndSelect('p.status', 's')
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
				.limit(100)
				.getResultList();

			await job.log(`[БД] К обработке: ${rows.length} записей (макс. 100)`);

			let totalProcessed = 0;
			let totalCreated = 0;
			let totalUpdated = 0;

			for (const row of rows) {
				try {
					const result = await this.processPdzRow(row, job);
					totalProcessed++;
					if (result.created) totalCreated++;
					else if (result.updated) totalUpdated++;
				} catch (error) {
					this.logger.error(`Ошибка обработки ПДЗ id=${row.id}:`, error);
					await job.log(`[ОШИБКА] id=${row.id}: ${(error as Error).message}`);
				}
			}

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

	private async processPdzRow(
		row: DashPdzEntity,
		job: Job,
	): Promise<{ created: boolean; updated: boolean }> {
		const existingDealId = row.bitrix?.dealId;
		const existingStatusId = row.bitrix?.statusId;
		const newStageId = STATUS_ID_TO_STAGE_MAP[row.status.id] ?? STATUS_ID_TO_STAGE_MAP[1];

		const opportunity = pdzToNumber(row.pdz);
		const assignedById =
			row.companyDepartment?.responsible?.bitrixId ?? PDZ_ASSIGNED_BY_FALLBACK_ID;
		const companyName = row.companyDepartment?.company?.name ?? '';
		const departmentTitle = row.companyDepartment?.department?.title ?? '';
		const dealTitle = [companyName, departmentTitle].filter(Boolean).join(' ') || `ПДЗ #${row.id}`;

		if (existingDealId) {
			const statusChanged = existingStatusId !== row.status.id;
			const pdzStored = row.bitrix?.pdz;
			const pdzChanged = pdzToNumber(pdzStored) !== opportunity;

			if (!statusChanged && !pdzChanged) {
				await job.log(
					`[ПРОПУСК] id=${row.id}, сделка: ${existingDealId}, данные не изменились`,
				);
				return { created: false, updated: false };
			}

			const changeParts: string[] = [];
			if (statusChanged) changeParts.push(`статус ${existingStatusId}→${row.status.id}`);
			if (pdzChanged) changeParts.push(`pdz ${pdzToNumber(pdzStored)}→${opportunity}`);
			await job.log(
				`[ОБНОВЛЕНИЕ] id=${row.id}, сделка: ${existingDealId}, ${changeParts.join(', ')}`,
			);

			const updateFields: Record<string, unknown> = {
				STAGE_ID: newStageId,
				OPPORTUNITY: opportunity,
				ASSIGNED_BY_ID: assignedById,
				TITLE: dealTitle,
			};

			try {
				await this.bitrixService.updateDeal(existingDealId, updateFields);

				if (!row.bitrix) row.bitrix = { dealId: existingDealId };
				row.bitrix.dealId = existingDealId;
				row.bitrix.statusId = row.status.id;
				row.bitrix.pdz = opportunity;
				await this.em.persistAndFlush(row);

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
			`[СОЗДАНИЕ] id=${row.id}, стадия: ${newStageId}, ответственный: ${assignedById}, pdz: ${opportunity}`,
		);

		const createFields: Record<string, unknown> = {
			TITLE: dealTitle,
			CATEGORY_ID: this.FUNNEL_ID,
			STAGE_ID: newStageId,
			OPPORTUNITY: opportunity,
			ASSIGNED_BY_ID: assignedById,
			BEGINDATE: new Date().toISOString().split('T')[0],
			COMMENTS: `ПДЗ. company_department_id: ${row.companyDepartment?.id ?? '-'}, дней просрочки: ${row.daysPastDue}, ОДЗ: ${row.odz}`,
		};

		try {
			const createResult = await this.bitrixService.createDeal({
				fields: createFields,
			});

			if (!createResult?.result) {
				throw new Error('Не удалось создать сделку: результат пустой');
			}

			const dealId = String(createResult.result);
			row.bitrix = {
				dealId,
				statusId: row.status.id,
				pdz: opportunity,
			};
			await this.em.persistAndFlush(row);

			await job.log(`[СОЗДАНО] ✓ Сделка ${dealId} для ПДЗ id=${row.id}`);
			this.logger.log(`Создана сделка ${dealId} для ПДЗ id=${row.id}`);
			return { created: true, updated: false };
		} catch (error) {
			this.logger.error(`Ошибка создания сделки для ПДЗ id=${row.id}:`, error);
			await job.log(`[ОШИБКА] Не удалось создать сделку: ${(error as Error).message}`);
			throw error;
		}
	}
}
