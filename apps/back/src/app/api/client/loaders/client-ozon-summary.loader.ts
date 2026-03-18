import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { BonusPersonRewardEntity, BonusPromocodeEntity, ClientContactEntity } from '@ets/service';
import { periodToDate } from '@ets/types/ts';
import { ClientOzonSummaryFilterInput } from '../model/client-ozon-summary-filter.input';
import { ClientOzonSummaryOutput } from '../model/client-ozon-summary.output';

export type ClientOzonSummaryKey = {
	clientId: number;
	filter?: ClientOzonSummaryFilterInput | null;
};

function resolvePeriod(filter?: ClientOzonSummaryFilterInput | null): [Date, Date] | null {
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
 * DataLoader сводки по бонусной программе Ozon по клиенту (как в siteapi CompanyDepartmentTable).
 * Начислено: SUM(bonus_person_reward.value). Списано: SUM(bonus_promocode.price).
 * Связь по клиенту: client -> clientContacts -> contact -> bonusPerson (как в фильтре ozon.enabled).
 * Считаем суммы по bonus_person_id, затем разносим по клиентам по этой связке.
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientOzonSummaryByClientDataLoader {
	private loader: DataLoader<ClientOzonSummaryKey, ClientOzonSummaryOutput | null>;

	constructor(private readonly em: EntityManager) {
		this.loader = new DataLoader<ClientOzonSummaryKey, ClientOzonSummaryOutput | null>(
			async (keys: readonly ClientOzonSummaryKey[]) => {
				if (!keys.length) return [];

				const keysByFilter = new Map<string, ClientOzonSummaryKey[]>();
				for (const key of keys) {
					const filterKey = JSON.stringify(key.filter ?? {});
					const group = keysByFilter.get(filterKey);
					if (group) {
						group.push(key);
					} else {
						keysByFilter.set(filterKey, [key]);
					}
				}

				const resultMap = new Map<string, Map<number, ClientOzonSummaryOutput | null>>();

				for (const [, groupKeys] of keysByFilter) {
					const filter = groupKeys[0]?.filter ?? null;
					const clientIds = [...new Set(groupKeys.map(k => k.clientId))];
					const period = resolvePeriod(filter);
					const clientToBp = await this.getClientToBonusPersonMap(clientIds);

					const { accruedByClient, spentByClient } = await this.loadTotalsByClient(
						clientIds,
						clientToBp,
					);
					let accruedPeriod = new Map<number, number>();
					let spentPeriod = new Map<number, number>();
					if (period && clientIds.length > 0) {
						[accruedPeriod, spentPeriod] = await Promise.all([
							this.loadAccruedForPeriod(clientIds, period, clientToBp),
							this.loadSpentForPeriod(clientIds, period, clientToBp),
						]);
					}

					const summaryByClient = new Map<number, ClientOzonSummaryOutput | null>();
					for (const clientId of clientIds) {
						const totalAccrued = accruedByClient.get(clientId) ?? 0;
						const totalSpent = spentByClient.get(clientId) ?? 0;
						const freeRemainder = totalAccrued - totalSpent;
						summaryByClient.set(clientId, {
							allAccrued: totalAccrued,
							allSpent: totalSpent,
							accruedForPeriod: period ? (accruedPeriod.get(clientId) ?? 0) : 0,
							spentForPeriod: period ? (spentPeriod.get(clientId) ?? 0) : 0,
							freeRemainder,
						});
					}
					resultMap.set(JSON.stringify(filter ?? {}), summaryByClient);
				}

				return keys.map(key => {
					const map = resultMap.get(JSON.stringify(key.filter ?? {}));
					return map?.get(key.clientId) ?? null;
				});
			},
		);
	}

	/** clientId -> bonusPersonId[] по цепочке client -> clientContacts -> contact -> bonusPerson (approved). */
	private async getClientToBonusPersonMap(clientIds: number[]): Promise<Map<number, number[]>> {
		if (!clientIds.length) return new Map();
		const list = await this.em.find(
			ClientContactEntity,
			{
				client: { id: { $in: clientIds } },
				contact: { bonusPerson: { approved: true } },
			},
			{ populate: ['client', 'contact', 'contact.bonusPerson'] },
		);
		const map = new Map<number, number[]>();
		for (const cc of list) {
			const clientId =
				typeof cc.client === 'object' && cc.client
					? cc.client.id
					: (cc.client as unknown as number);
			const bp = cc.contact?.bonusPerson;
			const bpId = bp && (typeof bp === 'object' ? (bp as { id: number }).id : undefined);
			if (clientId != null && bpId != null) {
				const arr = map.get(clientId) ?? [];
				if (!arr.includes(bpId)) arr.push(bpId);
				map.set(clientId, arr);
			}
		}
		for (const clientId of clientIds) {
			if (!map.has(clientId)) map.set(clientId, []);
		}
		return map;
	}

	/** Всего начислено: SUM(bonus_person_reward.value). Всего списано: SUM(bonus_promocode.price). */
	private async loadTotalsByClient(
		clientIds: number[],
		clientToBp: Map<number, number[]>,
	): Promise<{
		accruedByClient: Map<number, number>;
		spentByClient: Map<number, number>;
	}> {
		if (!clientIds.length) {
			return { accruedByClient: new Map(), spentByClient: new Map() };
		}
		const allBpIds = [...new Set(Array.from(clientToBp.values()).flat())];
		if (allBpIds.length === 0) {
			const zero = new Map<number, number>();
			for (const id of clientIds) zero.set(id, 0);
			return { accruedByClient: zero, spentByClient: new Map(zero) };
		}

		const [accruedByBp, spentByBp] = await Promise.all([
			this.em
				.createQueryBuilder(BonusPersonRewardEntity, 'bpr')
				.select([
					raw('bpr.bonus_person_id as ref'),
					raw('COALESCE(SUM(bpr.value), 0) as total'),
				])
				.where({ bonusPerson: { id: { $in: allBpIds } } })
				.groupBy([raw('bpr.bonus_person_id')])
				.execute<{ ref: number; total: string }[]>(),
			this.em
				.createQueryBuilder(BonusPromocodeEntity, 'bpc')
				.select([
					raw('bpc.bonus_person as ref'),
					raw('COALESCE(SUM(bpc.price), 0) as total'),
				])
				.where({ bonusPerson: { id: { $in: allBpIds } } })
				.groupBy([raw('bpc.bonus_person')])
				.execute<{ ref: number; total: string }[]>(),
		]);

		const accruedMap = new Map<number, number>();
		for (const r of accruedByBp) accruedMap.set(Number(r.ref), Number(r.total));
		const spentMapBp = new Map<number, number>();
		for (const r of spentByBp) spentMapBp.set(Number(r.ref), Number(r.total));

		const accruedByClient = new Map<number, number>();
		const spentByClient = new Map<number, number>();
		for (const clientId of clientIds) {
			const bpIds = clientToBp.get(clientId) ?? [];
			accruedByClient.set(
				clientId,
				bpIds.reduce((s, bid) => s + (accruedMap.get(bid) ?? 0), 0),
			);
			spentByClient.set(
				clientId,
				bpIds.reduce((s, bid) => s + (spentMapBp.get(bid) ?? 0), 0),
			);
		}
		return { accruedByClient, spentByClient };
	}

	/** Начислено за период: SUM(bonus_person_reward.value) по date_create. */
	private async loadAccruedForPeriod(
		clientIds: number[],
		period: [Date, Date],
		clientToBp: Map<number, number[]>,
	): Promise<Map<number, number>> {
		const allBpIds = [...new Set(Array.from(clientToBp.values()).flat())];
		if (allBpIds.length === 0) {
			const m = new Map<number, number>();
			for (const id of clientIds) m.set(id, 0);
			return m;
		}
		const results = await this.em
			.createQueryBuilder(BonusPersonRewardEntity, 'bpr')
			.select([
				raw('bpr.bonus_person_id as ref'),
				raw('COALESCE(SUM(bpr.value), 0) as total'),
			])
			.where({
				bonusPerson: { id: { $in: allBpIds } },
				dateCreate: { $gte: period[0], $lte: period[1] },
			})
			.groupBy([raw('bpr.bonus_person_id')])
			.execute<{ ref: number; total: string }[]>();

		const byBp = new Map<number, number>();
		for (const r of results) byBp.set(Number(r.ref), Number(r.total));
		const map = new Map<number, number>();
		for (const clientId of clientIds) {
			const bpIds = clientToBp.get(clientId) ?? [];
			map.set(
				clientId,
				bpIds.reduce((s, bid) => s + (byBp.get(bid) ?? 0), 0),
			);
		}
		return map;
	}

	/** Списано за период: SUM(bonus_promocode.price) по dateCreate. */
	private async loadSpentForPeriod(
		clientIds: number[],
		period: [Date, Date],
		clientToBp: Map<number, number[]>,
	): Promise<Map<number, number>> {
		const allBpIds = [...new Set(Array.from(clientToBp.values()).flat())];
		if (allBpIds.length === 0) {
			const m = new Map<number, number>();
			for (const id of clientIds) m.set(id, 0);
			return m;
		}
		const results = await this.em
			.createQueryBuilder(BonusPromocodeEntity, 'bpc')
			.select([raw('bpc.bonus_person as ref'), raw('COALESCE(SUM(bpc.price), 0) as total')])
			.where({
				bonusPerson: { id: { $in: allBpIds } },
				dateCreate: { $gte: period[0], $lte: period[1] },
			})
			.groupBy([raw('bpc.bonus_person')])
			.execute<{ ref: number; total: string }[]>();

		const byBp = new Map<number, number>();
		for (const r of results) byBp.set(Number(r.ref), Number(r.total));
		const map = new Map<number, number>();
		for (const clientId of clientIds) {
			const bpIds = clientToBp.get(clientId) ?? [];
			map.set(
				clientId,
				bpIds.reduce((s, bid) => s + (byBp.get(bid) ?? 0), 0),
			);
		}
		return map;
	}

	ozonSummaryByClient() {
		return this.loader;
	}
}
