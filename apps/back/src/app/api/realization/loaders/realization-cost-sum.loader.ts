import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { RealizationProductEntity } from '@ets/service';

/**
 * Realization Cost Sum DataLoader
 *
 * @description DataLoader для суммы себестоимости (costSum) по realizationId.
 * Выполняет sum(realization_product.cost_sum) group by realization_id для батча id.
 */
@Injectable({ scope: Scope.REQUEST })
export class RealizationCostSumDataLoader {
	private costSumLoader: DataLoader<number, number | null>;

	constructor(private readonly em: EntityManager) {
		this.costSumLoader = new DataLoader<number, number | null>(
			async (realizationIds: readonly number[]) => {
				if (!realizationIds.length) return [];

				const ids = [...new Set(realizationIds)];

				const qb = this.em.createQueryBuilder(RealizationProductEntity, 'rp');
				qb.select(['realization', raw('COALESCE(SUM((rp.cost_sum)::float8), 0) as total')])
					.where({ realization: { $in: ids } })
					.groupBy(['realization']);

				const results = (await qb.execute()) as Array<{ realization: number; total: string }>;

				const sumByRealizationId = new Map<number, number>();
				for (const row of results) {
					const id = Number(row.realization);
					const total = parseFloat(row.total ?? '0') || 0;
					sumByRealizationId.set(id, total);
				}

				return realizationIds.map(id => sumByRealizationId.get(id) ?? null);
			},
		);
	}

	costSum(): DataLoader<number, number | null> {
		return this.costSumLoader;
	}
}
