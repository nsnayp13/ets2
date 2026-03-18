import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { LoyaltyRewardEntity, LoyaltyProductOrderEntity } from '@ets/service';
import { periodToDate } from '@ets/types/ts';
import { ClientLoyaltySummaryFilterInput } from '../model/client-loyalty-summary-filter.input';
import { ClientLoyaltySummaryOutput } from '../model/client-loyalty-summary.output';

export type ClientLoyaltySummaryKey = {
	clientId: number;
	companyId: number;
	filter?: ClientLoyaltySummaryFilterInput | null;
};

/** Приоритет: период двумя датами (period), затем periodType. */
function resolvePeriod(filter?: ClientLoyaltySummaryFilterInput | null): [Date, Date] | null {
	if (!filter) return null;
	if (filter.period && filter.period.length === 2) {
		return [filter.period[0], filter.period[1]];
	}
	if (filter.periodType) {
		return periodToDate(filter.periodType);
	}
	return null;
}

/**
 * DataLoader сводки по программе лояльности (только loyalty_*, без Ozon/BonusPerson).
 * Формулы начисления и списания совпадают с CompanyLoyaltyScopeDataLoader:
 * - начислено: SUM(lr.value) по loyalty_reward, lr.available = true
 * - списано: SUM(lpo.price) по loyalty_product_order
 * По компании клиента возвращает пять полей + период при заданном filter.period/periodType.
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientLoyaltySummaryByClientDataLoader {
	private loader: DataLoader<ClientLoyaltySummaryKey, ClientLoyaltySummaryOutput | null>;

	constructor(private readonly em: EntityManager) {
		this.loader = new DataLoader<ClientLoyaltySummaryKey, ClientLoyaltySummaryOutput | null>(
			async (keys: readonly ClientLoyaltySummaryKey[]) => {
				if (!keys.length) return [];

				const keysByFilter = new Map<string, ClientLoyaltySummaryKey[]>();
				for (const key of keys) {
					const filterKey = JSON.stringify(key.filter ?? {});
					const group = keysByFilter.get(filterKey);
					if (group) {
						group.push(key);
					} else {
						keysByFilter.set(filterKey, [key]);
					}
				}

				const resultMap = new Map<string, Map<number, ClientLoyaltySummaryOutput | null>>();

				for (const [filterKey, groupKeys] of keysByFilter) {
					const filter = groupKeys[0]?.filter ?? null;
					const companyIds = [...new Set(groupKeys.map(k => k.companyId))];
					const period = resolvePeriod(filter);

					// Всего начислено и всего списано по компании (как в CompanyLoyaltyScopeDataLoader), для freeRemainder
					const { accruedTotalByCompany, spentTotalByCompany } =
						await this.loadTotalsByCompany(companyIds);

					// Сгорание: начисления старше 1 года (дата начисления < now - 1 year)
					const burnCutoff = new Date();
					burnCutoff.setFullYear(burnCutoff.getFullYear() - 1);
					const pointsToBurnByCompany = await this.loadAccruedBeforeCutoff(
						companyIds,
						burnCutoff,
					);

					// За период: начислено и списано (списание = price * qty)
					let accruedByCompany = new Map<number, number>();
					let spentByCompany = new Map<number, number>();
					if (period && companyIds.length > 0) {
						[accruedByCompany, spentByCompany] = await Promise.all([
							this.loadAccruedForPeriod(companyIds, period),
							this.loadSpentForPeriod(companyIds, period),
						]);
					}

					const summaryByCompany = new Map<number, ClientLoyaltySummaryOutput | null>();
					for (const companyId of companyIds) {
						const totalAccrued = accruedTotalByCompany.get(companyId) ?? 0;
						const totalSpent = spentTotalByCompany.get(companyId) ?? 0;
						const freeRemainder = Math.max(0, totalAccrued - totalSpent);
						const pointsToBurnRaw = pointsToBurnByCompany.get(companyId) ?? 0;
						// Сумма сгорания не может превышать свободный остаток
						const pointsToBurn = Math.min(pointsToBurnRaw, freeRemainder);
						// Остаток после сгорания = текущий свободный остаток − сумма сгорания
						const freeRemainderAfterBurn = Math.max(0, freeRemainder - pointsToBurn);
						summaryByCompany.set(companyId, {
							allAccrued: totalAccrued,
							allSpent: totalSpent,
							accruedForPeriod: period ? (accruedByCompany.get(companyId) ?? 0) : 0,
							spentForPeriod: period ? (spentByCompany.get(companyId) ?? 0) : 0,
							freeRemainder,
							pointsToBurn,
							freeRemainderAfterBurn,
						});
					}

					resultMap.set(filterKey, summaryByCompany);
				}

				return keys.map(key => {
					const filterKey = JSON.stringify(key.filter ?? {});
					const map = resultMap.get(filterKey);
					return map?.get(key.companyId) ?? null;
				});
			},
		);
	}

	/**
	 * Начисления по компании с датой начисления строго до cutoffDate (для сгорания: начисления старше 1 года).
	 */
	private async loadAccruedBeforeCutoff(
		companyIds: number[],
		cutoffDate: Date,
	): Promise<Map<number, number>> {
		if (!companyIds.length) return new Map();

		const results = await this.em
			.createQueryBuilder(LoyaltyRewardEntity, 'lr')
			.select(['c.id as company_id', raw('COALESCE(SUM(lr.value), 0) as total')])
			.innerJoin('lr.loyalty', 'l')
			.innerJoin('l.company', 'c')
			.where({
				'lr.available': true,
				'c.id': { $in: companyIds },
				'lr.dateCreate': { $lt: cutoffDate },
			})
			.groupBy(['c.id'])
			.execute<{ company_id: number; total: string }[]>();

		const map = new Map<number, number>();
		for (const r of results) {
			map.set(r.company_id, Number(r.total));
		}
		for (const companyId of companyIds) {
			if (!map.has(companyId)) map.set(companyId, 0);
		}
		return map;
	}

	/**
	 * Всего начислено (loyalty_reward) и всего списано (loyalty_product_order: price*qty) по компании.
	 * Та же логика, что в CompanyLoyaltyScopeDataLoader, но списание через price*qty.
	 */
	private async loadTotalsByCompany(companyIds: number[]): Promise<{
		accruedTotalByCompany: Map<number, number>;
		spentTotalByCompany: Map<number, number>;
	}> {
		if (!companyIds.length) {
			return {
				accruedTotalByCompany: new Map(),
				spentTotalByCompany: new Map(),
			};
		}

		const [rewardsResults, ordersResults] = await Promise.all([
			this.em
				.createQueryBuilder(LoyaltyRewardEntity, 'lr')
				.select(['c.id as company_id', raw('COALESCE(SUM(lr.value), 0) as total')])
				.innerJoin('lr.loyalty', 'l')
				.innerJoin('l.company', 'c')
				.where({
					'lr.available': true,
					'c.id': { $in: companyIds },
				})
				.groupBy(['c.id'])
				.execute<{ company_id: number; total: string }[]>(),
			this.em
				.createQueryBuilder(LoyaltyProductOrderEntity, 'lpo')
				.select([
					'c.id as company_id',
					raw('COALESCE(SUM(lpo.price * lpo.qty), 0) as total'),
				])
				.innerJoin('lpo.loyalty', 'l')
				.innerJoin('l.company', 'c')
				.where({ 'c.id': { $in: companyIds } })
				.groupBy(['c.id'])
				.execute<{ company_id: number; total: string }[]>(),
		]);

		const accruedMap = new Map<number, number>();
		for (const r of rewardsResults) {
			accruedMap.set(r.company_id, Number(r.total));
		}
		const spentMap = new Map<number, number>();
		for (const o of ordersResults) {
			spentMap.set(o.company_id, Number(o.total));
		}
		for (const companyId of companyIds) {
			if (!accruedMap.has(companyId)) accruedMap.set(companyId, 0);
			if (!spentMap.has(companyId)) spentMap.set(companyId, 0);
		}
		return {
			accruedTotalByCompany: accruedMap,
			spentTotalByCompany: spentMap,
		};
	}

	private async loadAccruedForPeriod(
		companyIds: number[],
		period: [Date, Date],
	): Promise<Map<number, number>> {
		const results = await this.em
			.createQueryBuilder(LoyaltyRewardEntity, 'lr')
			.select(['c.id as company_id', raw('COALESCE(SUM(lr.value), 0) as total')])
			.innerJoin('lr.loyalty', 'l')
			.innerJoin('l.company', 'c')
			.where({
				'c.id': { $in: companyIds },
				'lr.dateCreate': { $gte: period[0], $lte: period[1] },
			})
			.groupBy(['c.id'])
			.execute<{ company_id: number; total: string }[]>();

		const map = new Map<number, number>();
		for (const r of results) {
			map.set(r.company_id, Number(r.total));
		}
		for (const companyId of companyIds) {
			if (!map.has(companyId)) map.set(companyId, 0);
		}
		return map;
	}

	/** Списанные за период: сумма loyalty_product_order (price * qty) по дате заказа */
	private async loadSpentForPeriod(
		companyIds: number[],
		period: [Date, Date],
	): Promise<Map<number, number>> {
		const results = await this.em
			.createQueryBuilder(LoyaltyProductOrderEntity, 'lpo')
			.select(['c.id as company_id', raw('COALESCE(SUM(lpo.price * lpo.qty), 0) as total')])
			.innerJoin('lpo.loyalty', 'l')
			.innerJoin('l.company', 'c')
			.innerJoin('lpo.order', 'o')
			.where({
				'c.id': { $in: companyIds },
				'o.dateCreate': { $gte: period[0], $lte: period[1] },
			})
			.groupBy(['c.id'])
			.execute<{ company_id: number; total: string }[]>();

		const map = new Map<number, number>();
		for (const r of results) {
			map.set(r.company_id, Number(r.total));
		}
		for (const companyId of companyIds) {
			if (!map.has(companyId)) map.set(companyId, 0);
		}
		return map;
	}

	loyaltySummaryByClient() {
		return this.loader;
	}
}
