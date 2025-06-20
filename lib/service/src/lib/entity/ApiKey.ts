import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Customer } from './Customer';

@Entity({ schema: 'cstmr' })
export class ApiKey {
	@ManyToOne({ entity: () => Customer })
	customer!: Customer;

	@Property({ fieldName: 'accessToken', length: 255 })
	accessToken!: string;

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ fieldName: 'secretKey', length: 255 })
	secretKey!: string;
}
