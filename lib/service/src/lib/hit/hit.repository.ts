import { EntityRepository, FilterQuery, raw } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { HitEntity } from './hit.entity';
import { HitFilterType } from './hit.types';

/**
 * Hit Repository
 *
 * @description Слой доступа к данным для Hit.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class HitRepository extends EntityRepository<HitEntity> {
	private readonly logger = new Logger(HitRepository.name);

	/**
	 * Фильтрация Hit по заданным критериям
	 *
	 * @param filter - Фильтр типа HitFilterType
	 * @returns Promise<HitEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: HitFilterType = {}): Promise<HitEntity[]> {
		const { anchorHitId, ...plainFilter } = filter;
		const q: FilterQuery<HitEntity> = {};

		// Фильтр по ID
		if (plainFilter.ids && plainFilter.ids.length > 0) {
			q.id = { $in: plainFilter.ids };
		}

		// Фильтр по Account IDs
		if (plainFilter.accountIds && plainFilter.accountIds.length > 0) {
			q.account = { $in: plainFilter.accountIds };
		}

		// Фильтр по Product IDs
		if (plainFilter.productIds && plainFilter.productIds.length > 0) {
			q.product = { $in: plainFilter.productIds };
		}

		// Фильтр по Client IDs (через JOIN с Account -> ClientAccount -> Client)
		if (plainFilter.clientIds && plainFilter.clientIds.length > 0) {
			q.account = { clientAccount: { client: { $in: plainFilter.clientIds } } };
		}

		// Фильтр по периоду (dateCreate)
		if (plainFilter.period && plainFilter.period.length === 2) {
			const [from, to] = plainFilter.period;
			q.dateCreate = { $gte: from, $lte: to } as any;
		}

		// Фильтр по наличию менеджера (isManager)
		if (plainFilter.isManager !== undefined) {
			if (plainFilter.isManager === true) {
				q.user = { $ne: null };
			} else {
				q.user = null;
			}
		}

		if (anchorHitId !== undefined) {
			const anchorHit = await this.findOne({ id: anchorHitId });

			if (!anchorHit) {
				this.logger.warn(
					`Anchor hit with id ${anchorHitId} not found. Returning empty result.`,
				);
				return [];
			}

			const startOfDay = new Date(anchorHit.dateCreate);
			startOfDay.setHours(0, 0, 0, 0);

			const endOfDay = new Date(anchorHit.dateCreate);
			endOfDay.setHours(23, 59, 59, 999);

			q.account = anchorHit.account;
			q.dateCreate = { $gte: startOfDay, $lte: endOfDay } as any;
		}

		return this.find(q);
	}

	/**
	 * Одним запросом: для каждого account id максимальная `dateCreate` (`dc`) по всем hit.
	 * Аккаунты без строк в `hstry.hit` в `Map` не попадают — вызывающий (DataLoader) трактует как `null`.
	 */
	async findLastHitDateByAccountIds(accountIds: number[]): Promise<Map<number, Date | null>> {
		const out = new Map<number, Date | null>();
		if (accountIds.length === 0) {
			return out;
		}
		const ids = [...new Set(accountIds)];
		type Row = { customer_id: number; last_dc: Date | string };
		const rows = await this.createQueryBuilder('h')
			.select([raw('h.customer_id as customer_id'), raw('max(h.dc) as last_dc')])
			.where({ account: { $in: ids } })
			.groupBy(raw('h.customer_id'))
			.execute<Row[]>();

		for (const row of rows) {
			const accountId = Number(row.customer_id);
			const v = row.last_dc;
			const date = v instanceof Date ? v : new Date(String(v));
			out.set(accountId, Number.isNaN(date.getTime()) ? null : date);
		}
		return out;
	}

	/**
	 * Одним запросом: для каждого client id (`cstmr.company_department`) максимальный `dc` по всем hit
	 * всех привязанных аккаунтов (`company_department_account` → `hstry.hit.customer_id`).
	 * Клиенты без связки или без hit в `Map` не попадают — вызывающий трактует как `null`.
	 */
	async findLastHitDateByClientIds(clientIds: number[]): Promise<Map<number, Date | null>> {
		const out = new Map<number, Date | null>();
		if (clientIds.length === 0) {
			return out;
		}
		const ids = [...new Set(clientIds)];
		const placeholders = ids.map(() => '?').join(', ');
		const sql = `
			select ca.company_department_id::bigint as client_id, max(h.dc) as last_dc
			from cstmr.company_department_account ca
			inner join hstry.hit h on h.customer_id = ca.account_id
			where ca.company_department_id in (${placeholders})
			group by ca.company_department_id`;
		type Row = { client_id: string | number; last_dc: Date | string };
		const rows = await this.getEntityManager()
			.getConnection()
			.execute<Row[]>(sql, ids);

		for (const row of rows) {
			const clientId = Number(row.client_id);
			const v = row.last_dc;
			const date = v instanceof Date ? v : new Date(String(v));
			out.set(clientId, Number.isNaN(date.getTime()) ? null : date);
		}
		return out;
	}
}
