import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';
import { ContactPerson } from './ContactPerson';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'cstmr' })
export class CompanyDepartmentContactPersonHistory {
	[OptionalProps]?: 'dateCreate';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => CompanyDepartment })
	companyDepartment!: CompanyDepartment;

	@ManyToOne({ entity: () => ContactPerson })
	contactPerson!: ContactPerson;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ defaultRaw: 'now()' })
	dateCreate!: Date;

	@Property({ columnType: 'text', nullable: true })
	coment?: string;
}
