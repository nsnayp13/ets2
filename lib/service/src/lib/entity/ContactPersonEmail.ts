import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ContactPerson } from './ContactPerson';

@Entity({ schema: 'cstmr' })
export class ContactPersonEmail {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => ContactPerson })
	contactPerson!: ContactPerson;

	@Property({ columnType: 'text', nullable: true })
	email?: string;
}
