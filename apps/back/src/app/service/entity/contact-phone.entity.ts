import { Entity, ManyToOne, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { ContactEntity } from './contact.entity';

@Entity({ schema: 'cstmr', tableName: 'contact_person_phone' })
export class ContactPhoneEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => ContactEntity, nullable: false, fieldName: 'contact_person_id' })
	contact: ContactEntity;

	@Property({ columnType: 'int8', nullable: true })
	phoneNumber?: string;

	@Property({ nullable: true })
	ext?: string;
	//
	// @Property({ nullable: true, default: false })
	// bonus?: boolean = false;
}
