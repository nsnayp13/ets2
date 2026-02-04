import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { BonusPersonRewardEntity } from '@ets/service';

@Injectable({ scope: Scope.REQUEST })
export class CompanyOzonScopeDataLoader {
	private ozonScopeLoader: DataLoader<number, number>;

	constructor(private em: EntityManager) {
		this.ozonScopeLoader = new DataLoader<number, number>(
			async (companyIds: readonly number[]) => {
				if (!companyIds.length) return [];

				const results = await this.em
					.createQueryBuilder(BonusPersonRewardEntity, 'bpr')
					.select(['c.id as company_id', raw('COALESCE(SUM(bpr.value), 0) as total')])
					.leftJoin('bpr.bonusPerson', 'bp')
					.leftJoin('bp.contactPerson', 'cp')
					.innerJoin('cp.clientContact', 'cc')
					.innerJoin('cc.client', 'cl')
					.innerJoin('cl.company', 'c')
					.where({
						'c.id': { $in: [...companyIds] },
					})
					.groupBy(['c.id'])
					.execute<{ company_id: number; total: string }[]>();

				const scopeMap = new Map<number, number>();
				for (const result of results) {
					scopeMap.set(result.company_id, Number(result.total));
				}

				return companyIds.map(companyId => scopeMap.get(companyId) || 0);
			},
		);
	}

	ozonScope() {
		return this.ozonScopeLoader;
	}
}
