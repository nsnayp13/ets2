import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Order } from './Order';
import { Souvenir } from './Souvenir';

@Entity({ schema: 'ordr' })
export class SouvenirOrder {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Souvenir })
	souvenir!: Souvenir;

	@ManyToOne({ entity: () => Order })
	order!: Order;

	@Property()
	qty!: number;
}
