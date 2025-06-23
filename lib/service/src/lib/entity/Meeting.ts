import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { AddressData } from './AddressData';
import { CompanyDepartment } from './CompanyDepartment';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'cstmr' })
export class Meeting {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => CompanyDepartment })
	companyDepartment!: CompanyDepartment;

	@ManyToOne({ entity: () => AddressData })
	address!: AddressData;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ columnType: 'text', nullable: true })
	text1?: string;

	@Property({ columnType: 'text', nullable: true })
	text2?: string;

	@Property({ columnType: 'text', nullable: true })
	text3?: string;

	@Property({ columnType: 'date' })
	date!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ length: 6, nullable: true })
	dateCreate?: Date;

	@Property({ nullable: true })
	potential?: number;

	@Property({ nullable: true })
	wirksam?: number;

	@Property({ nullable: true })
	aggregateId?: number;

	@Property({ nullable: true })
	aggregate?: number;
}
