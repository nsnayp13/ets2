import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { OrderEntity, OrderRepository } from '@ets/service';

/**
 * Order By Account DataLoader
 *
 * Батчит загрузку заказов по accountId.
 */
@Injectable({ scope: Scope.REQUEST })
export class OrderByAccountDataLoader {
	private byAccountLoader: DataLoader<number, OrderEntity[]>;

	constructor(private orderRepo: OrderRepository) {
		this.byAccountLoader = new DataLoader<number, OrderEntity[]>(
			async (accountIds: readonly number[]) => {
				if (!accountIds.length) return [];
				const orders = await this.orderRepo.filter({ accountIds: [...accountIds] });
				const map = new Map<number, OrderEntity[]>();
				for (const id of accountIds) map.set(id, []);
				for (const order of orders) {
					const aid = order.account?.id;
					if (aid != null && map.has(aid)) {
						map.get(aid).push(order);
					}
				}
				return accountIds.map(id => map.get(id) ?? []);
			},
		);
	}

	byAccount() {
		return this.byAccountLoader;
	}
}
