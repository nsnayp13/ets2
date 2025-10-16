import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ContactEntity } from './contact.entity';
import { ContactPhoneRepository } from './contact-phone.repository';

@Entity({
	schema: 'cstmr',
	tableName: 'contact_person_phone',
	repository: () => ContactPhoneRepository,
})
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
