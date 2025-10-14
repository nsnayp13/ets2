import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { AccountEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable()
export class CustomerDataLoader {
	private customerLoader: DataLoader<number, AccountEntity | null>;

	constructor(private em: EntityManager) {
		this.customerLoader = new DataLoader<number, AccountEntity | null>(
			async (customerIds: readonly number[]) => {
				const customers = await this.em.find(AccountEntity, {
					id: { $in: [...customerIds] },
				});

				const customerMap = new Map(customers.map(customer => [customer.id, customer]));

				return customerIds.map(id => customerMap.get(id) || null);
			},
		);
	}

	customer() {
		return this.customerLoader;
	}
}
