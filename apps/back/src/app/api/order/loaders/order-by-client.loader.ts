import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { OrderEntity, OrderRepository } from '@ets/service';

/**
 * Order By Client DataLoader
 * Батчит загрузку заказов по clientId (через account -> clientAccount -> client).
 */
@Injectable({ scope: Scope.REQUEST })
export class OrderByClientDataLoader {
	private byClientLoader: DataLoader<number, OrderEntity[]>;

	constructor(private orderRepo: OrderRepository) {
		this.byClientLoader = new DataLoader<number, OrderEntity[]>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];
				const orders = await this.orderRepo.filter({ clientIds: [...clientIds] });
				const map = new Map<number, OrderEntity[]>();
				for (const id of clientIds) map.set(id, []);
				for (const order of orders) {
					const cid = order.account?.clientAccount?.client?.id;
					if (cid != null && map.has(cid)) {
						map.get(cid).push(order);
					}
				}
				return clientIds.map(id => map.get(id) ?? []);
			},
		);
	}

	byClient() {
		return this.byClientLoader;
	}
}
