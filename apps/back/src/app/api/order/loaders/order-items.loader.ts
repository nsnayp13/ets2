import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ItemEntity, ItemRepository } from '@ets/service';

/**
 * Order Items DataLoader
 *
 * Батчит загрузку позиций заказа (ItemEntity[]) по orderId.
 */
@Injectable({ scope: Scope.REQUEST })
export class OrderItemsDataLoader {
	private byOrderLoader: DataLoader<number, ItemEntity[]>;

	constructor(private itemRepo: ItemRepository) {
		this.byOrderLoader = new DataLoader<number, ItemEntity[]>(
			async (orderIds: readonly number[]) => {
				if (!orderIds.length) return [];

				const items = await this.itemRepo.filter({ orderIds: [...orderIds] });

				const map = new Map<number, ItemEntity[]>();
				for (const id of orderIds) map.set(id, []);
				for (const item of items) {
					const oid = item.order?.id;
					if (oid != null && map.has(oid)) {
						map.get(oid).push(item);
					}
				}
				return orderIds.map(id => map.get(id) ?? []);
			},
		);
	}

	byOrder() {
		return this.byOrderLoader;
	}
}
