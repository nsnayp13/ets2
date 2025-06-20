import { Entity, Index, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';

@Entity({ schema: 'reports' })
@Index({
	name: 'company_department_stat_dc_comdep',
	properties: ['dateCreate', 'companyDepartment'],
})
export class CompanyDepartmentStat {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ length: 6 })
	dateCreate!: Date;

	@Property()
	orderSum!: number;

	@Property()
	hitSum!: number;

	@ManyToOne({ entity: () => CompanyDepartment })
	companyDepartment!: CompanyDepartment;
}
