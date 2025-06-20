import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { AddressData } from './AddressData';
import { CompanyDepartment } from './CompanyDepartment';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'cstmr' })
export class CompanyDepartmentAddressHistory {
	[OptionalProps]?: 'dateCreate';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => CompanyDepartment })
	companyDepartment!: CompanyDepartment;

	@ManyToOne({ entity: () => AddressData })
	address!: AddressData;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;

	@Property({ columnType: 'text', nullable: true })
	comment?: string;
}
