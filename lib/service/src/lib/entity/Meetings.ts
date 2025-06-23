import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { AddressData } from './AddressData';
import { Company } from './Company';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'cstmr' })
export class Meetings {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Company, nullable: true })
	company?: Company;

	@ManyToOne({ entity: () => UserEntity, nullable: true, index: 'fki_meetings_fkey_manager' })
	manager?: UserEntity;

	@ManyToOne({ entity: () => AddressData, nullable: true, index: 'fki_meetings_fkey_address' })
	address?: AddressData;

	@Property({ length: 6, nullable: true })
	meetingDate?: Date;

	@Property({ length: 6, nullable: true })
	creationDate?: Date;

	@Property({ columnType: 'text', nullable: true })
	content?: string;
}
