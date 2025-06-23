import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';
import { Customer } from './Customer';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'cstmr' })
export class CompanyDepartmentAccountHistory {
	[OptionalProps]?: 'dateCreate';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => CompanyDepartment })
	companyDepartment!: CompanyDepartment;

	@ManyToOne({ entity: () => Customer })
	account!: Customer;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;

	@Property({ columnType: 'text', nullable: true })
	comment?: string;
}
