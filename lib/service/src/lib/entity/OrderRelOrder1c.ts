import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { Document } from './Document';
import { Order } from './Order';

@Entity({ tableName: 'order_rel_order_1c', schema: 'ordr' })
@Unique({ name: 'order_site_order_1c_idx', properties: ['order', 'document'] })
export class OrderRelOrder1c {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Order })
	order!: Order;

	@ManyToOne({ entity: () => Document })
	document!: Document;
}
