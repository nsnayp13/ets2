import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { raw } from '@mikro-orm/core';
import { ItemEntity } from '@ets/service';

/**
 * DataLoader: orderId → число позиций в заказе (батч один запрос с GROUP BY).
 */
@Injectable({ scope: Scope.REQUEST })
export class OrderItemsCountDataLoader {
	private byOrderLoader: DataLoader<number, number>;

	constructor(private readonly em: EntityManager) {
		this.byOrderLoader = new DataLoader<number, number>(async (orderIds: readonly number[]) => {
			if (!orderIds.length) return [];

			const rows = await this.em
				.createQueryBuilder(ItemEntity, 'oi')
				.select(['oi.order_id as order_id', raw('count(*)::int as cnt')])
				.where({ 'oi.order': { $in: [...orderIds] } })
				.groupBy(['oi.order_id'])
				.execute<Array<{ order_id: number | string | null; cnt: number | string }>>();

			const map = new Map<number, number>();
			for (const row of rows) {
				if (row.order_id == null) continue;
				map.set(Number(row.order_id), Number(row.cnt));
			}
			return orderIds.map(id => map.get(id) ?? 0);
		});
	}

	byOrder() {
		return this.byOrderLoader;
	}
}
