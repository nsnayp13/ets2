import { Entity, OneToOne, Property } from '@mikro-orm/core';
import { Customer } from './Customer';

@Entity({ schema: 'mngr' })
export class TaskDep {
	@OneToOne({ entity: () => Customer, primary: true })
	customer!: Customer;

	@Property({ length: 6, nullable: true })
	dateCreate?: Date;

	@Property({ length: 6, nullable: true })
	dateDone?: Date;

	@Property({ columnType: 'text', nullable: true })
	comment?: string;
}
