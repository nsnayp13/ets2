import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { LoyaltyRewardEntity } from '@ets/service';

@Injectable()
export class CompanyLoyaltyScopeDataLoader {
	private loyaltyScopeLoader: DataLoader<number, number>;

	constructor(private em: EntityManager) {
		this.loyaltyScopeLoader = new DataLoader<number, number>(
			async (companyIds: readonly number[]) => {
				if (!companyIds.length) return [];

				const results = await this.em
					.createQueryBuilder(LoyaltyRewardEntity, 'lr')
					.select([
						'l.company_id as company_id',
						raw('COALESCE(SUM(lr.value), 0) as total'),
					])
					.leftJoin('lr.loyalty', 'l')
					.where({
						'lr.available': true,
						'l.company_id': { $in: [...companyIds] },
					})
					.groupBy(['l.company_id'])
					.execute<{ company_id: number; total: string }[]>();

				const scopeMap = new Map<number, number>();
				for (const result of results) {
					scopeMap.set(result.company_id, Number(result.total));
				}

				return companyIds.map(companyId => scopeMap.get(companyId) || 0);
			},
		);
	}

	loyaltyScope() {
		return this.loyaltyScopeLoader;
	}
}
