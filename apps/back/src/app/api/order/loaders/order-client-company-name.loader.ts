import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { OrderEntity } from '@ets/service';

/**
 * DataLoader: orderId → company.name клиента заказа (account → clientAccount → client → company).
 */
@Injectable({ scope: Scope.REQUEST })
export class OrderClientCompanyNameDataLoader {
	private byOrderLoader: DataLoader<number, string | null>;

	constructor(private readonly em: EntityManager) {
		this.byOrderLoader = new DataLoader<number, string | null>(async (orderIds: readonly number[]) => {
			if (!orderIds.length) return [];

			const rows = await this.em
				.createQueryBuilder(OrderEntity, 'o')
				.select(['o.id as oid', 'company.name as cname'])
				.leftJoin('o.account', 'account')
				.leftJoin('account.clientAccount', 'ca')
				.leftJoin('ca.client', 'client')
				.leftJoin('client.company', 'company')
				.where({ 'o.id': { $in: [...orderIds] } })
				.execute<Array<{ oid: number | string; cname: string | null }>>();

			const map = new Map<number, string | null>();
			for (const row of rows) {
				map.set(Number(row.oid), row.cname ?? null);
			}
			return orderIds.map(id => map.get(id) ?? null);
		});
	}

	byOrder() {
		return this.byOrderLoader;
	}
}
