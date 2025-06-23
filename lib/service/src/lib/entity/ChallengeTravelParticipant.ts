import { Entity, ManyToOne, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';
import { Customer } from './Customer';

@Entity({ schema: 'public' })
export class ChallengeTravelParticipant {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@OneToOne({ entity: () => CompanyDepartment })
	companyDepartment!: CompanyDepartment;

	@ManyToOne({ entity: () => Customer })
	customer!: Customer;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;
}
