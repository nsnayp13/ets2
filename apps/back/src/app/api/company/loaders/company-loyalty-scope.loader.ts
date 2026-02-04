import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { LoyaltyRewardEntity, LoyaltyProductOrderEntity } from '@ets/service';

@Injectable({ scope: Scope.REQUEST })
export class CompanyLoyaltyScopeDataLoader {
	private loyaltyScopeLoader: DataLoader<number, number>;

	constructor(private em: EntityManager) {
		this.loyaltyScopeLoader = new DataLoader<number, number>(
			async (companyIds: readonly number[]) => {
				if (!companyIds.length) return [];

				// Получаем сумму начисленных баллов (available rewards)
				const rewardsResults = await this.em
					.createQueryBuilder(LoyaltyRewardEntity, 'lr')
					.select(['c.id as company_id', raw('COALESCE(SUM(lr.value), 0) as total')])
					.innerJoin('lr.loyalty', 'l')
					.innerJoin('l.company', 'c')
					.where({
						'lr.available': true,
						'c.id': { $in: [...companyIds] },
					})
					.groupBy(['c.id'])
					.execute<{ company_id: number; total: string }[]>();

				// Получаем сумму потраченных баллов (loyalty product orders)
				const ordersResults = await this.em
					.createQueryBuilder(LoyaltyProductOrderEntity, 'lpo')
					.select(['c.id as company_id', raw('COALESCE(SUM(lpo.price), 0) as total')])
					.innerJoin('lpo.loyalty', 'l')
					.innerJoin('l.company', 'c')
					.where({
						'c.id': { $in: [...companyIds] },
					})
					.groupBy(['c.id'])
					.execute<{ company_id: number; total: string }[]>();

				// Создаем мапы для быстрого доступа
				const rewardsMap = new Map<number, number>();
				for (const result of rewardsResults) {
					rewardsMap.set(result.company_id, Number(result.total));
				}

				const ordersMap = new Map<number, number>();
				for (const result of ordersResults) {
					ordersMap.set(result.company_id, Number(result.total));
				}

				// Вычисляем остаток: начисленные - потраченные
				return companyIds.map(companyId => {
					const rewards = rewardsMap.get(companyId) || 0;
					const orders = ordersMap.get(companyId) || 0;
					const balance = rewards - orders;
					return Math.max(0, balance); // Остаток не может быть отрицательным
				});
			},
		);
	}

	loyaltyScope() {
		return this.loyaltyScopeLoader;
	}
}
