import { Entity, ManyToOne, PrimaryKey, Ref, Unique } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';
import { Requisite } from './Requisite';

@Entity({ schema: 'cstmr' })
@Unique({
	name: 'company_department_contractor_idx',
	properties: ['companyDepartment', 'contractor'],
})
export class CompanyDepartmentContractor {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => CompanyDepartment, ref: true })
	companyDepartment!: Ref<CompanyDepartment>;

	@ManyToOne({ entity: () => Requisite, ref: true })
	contractor!: Ref<Requisite>;
}
