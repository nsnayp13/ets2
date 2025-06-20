import { Entity, ManyToOne, OneToOne, PrimaryKey, Ref } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';
import { ContactPerson } from './ContactPerson';

@Entity({ schema: 'cstmr' })
export class CompanyDepartmentContactPerson {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => CompanyDepartment, ref: true })
	companyDepartment!: Ref<CompanyDepartment>;

	@OneToOne({ entity: () => ContactPerson, ref: true, inversedBy: 'companyDepartmentContact' })
	contactPerson!: Ref<ContactPerson>;
}
