import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Customer } from './Customer';

@Entity({ schema: 'cstmr' })
export class TokenUpdates {
	[OptionalProps]?: 'dateCreate';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Customer })
	customer!: Customer;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;
}
