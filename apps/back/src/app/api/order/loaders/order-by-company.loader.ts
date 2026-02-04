import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { OrderEntity, OrderRepository } from '@ets/service';

/**
 * Order By Company DataLoader
 * Батчит загрузку заказов по companyId (через account -> clientAccount -> client -> company).
 */
@Injectable({ scope: Scope.REQUEST })
export class OrderByCompanyDataLoader {
	private byCompanyLoader: DataLoader<number, OrderEntity[]>;

	constructor(private orderRepo: OrderRepository) {
		this.byCompanyLoader = new DataLoader<number, OrderEntity[]>(
			async (companyIds: readonly number[]) => {
				if (!companyIds.length) return [];
				const orders = await this.orderRepo.filter({ companyIds: [...companyIds] });
				const map = new Map<number, OrderEntity[]>();
				for (const id of companyIds) map.set(id, []);
				for (const order of orders) {
					const cid = order.account?.clientAccount?.client?.company?.id;
					if (cid != null && map.has(cid)) {
						map.get(cid).push(order);
					}
				}
				return companyIds.map(id => map.get(id) ?? []);
			},
		);
	}

	byCompany() {
		return this.byCompanyLoader;
	}
}
