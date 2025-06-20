import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Customer } from './Customer';

@Entity({ schema: 'cstmr', tableName: 'customer_notification_nosql' })
export class CustomerNotification {
	[OptionalProps]?: 'dateCreate' | 'read';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;

	@Property({ columnType: 'json' })
	json!: string;

	@ManyToOne({ entity: () => Customer })
	customer!: Customer;

	@Property({ default: false })
	read: boolean = false;
}
