import {
	Collection,
	Entity,
	ManyToOne,
	OneToMany,
	OneToOne,
	OptionalProps,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';
import { ContactEntity } from '../entity/contact.entity';
import { ContactPhoneEntity } from '../entity/contact-phone.entity';
import { BonusPersonDepartmentEntity } from './bonus-person-department.entity';
import { BonusPersonRepository } from './bonus-person.repository';

@Entity({ schema: 'public', tableName: 'bonus_person', repository: () => BonusPersonRepository })
export class BonusPersonEntity {
	[OptionalProps]?: 'approved' | 'dateCreate';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@OneToOne({ entity: () => ContactEntity, fieldName: 'contact_person_id' })
	contactPerson!: ContactEntity;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;

	@Property({ default: false })
	approved = false;

	@ManyToOne({ entity: () => ContactPhoneEntity, fieldName: 'phone_id' })
	phone!: ContactPhoneEntity;

	@OneToMany(() => BonusPersonDepartmentEntity, department => department.bonusPerson)
	departments = new Collection<BonusPersonDepartmentEntity>(this);
}
