import { Collection, Entity, OneToMany, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';

import { ClientContactEntity } from './client-contact.entity';
import { ContactPhoneEntity } from './contact-phone.entity';
import { BonusPersonEntity } from '../bonus/bonus-person.entity';
import { ContactRepository } from './contact.repository';

@Entity({ schema: 'cstmr', tableName: 'contact_person', repository: () => ContactRepository })
export class ContactEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 100, nullable: true })
	name: string | null;

	@Property({ length: 100, nullable: true })
	secondName: string | null;

	@Property({ length: 100, nullable: true })
	lastName: string | null;

	/* @description используется, чтобы показать в архиве внутрик карточки клиента */
	@Property({ default: true })
	enabled = true;

	// @ManyToOne({ entity: () => CompanyEntity, nullable: true, index: 'contactPersonCompanyIdx' })
	// company?: Ref<CompanyEntity>;
	//
	// @Property({ length: 150, nullable: true })
	// position?: string;
	//
	// /**@deprecated */
	// @Property({ nullable: true })
	// bxId?: number;
	//
	// /**@deprecated */
	// @Property({ nullable: true, default: false })
	// bonusEnabled?: boolean = false;
	// /**@deprecated */
	// @Property({ length: 6, nullable: true })
	// bonusStart?: Date;
	// /**@deprecated */
	// @Property({ nullable: true, default: false })
	// bonusApproved?: boolean = false;
	//
	// @Property({ columnType: 'date', nullable: true })
	// birthday?: string;
	//
	// @Property({ nullable: true })
	// remindBirthday?: boolean;
	//
	// @Property({ columnType: 'int2', nullable: true })
	// remindBefore?: number;
	// /**@deprecated  bonus*/

	@OneToOne({ entity: () => ClientContactEntity, mappedBy: 'contact' })
	clientContact?: ClientContactEntity;

	@OneToMany(() => ContactPhoneEntity, phone => phone.contact)
	phones = new Collection<ContactPhoneEntity>(this);

	@OneToOne({ entity: () => BonusPersonEntity, mappedBy: 'contactPerson' })
	bonusPerson?: BonusPersonEntity;
}
