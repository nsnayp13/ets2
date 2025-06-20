import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';

@Entity({ schema: 'cstmr' })
export class CompanyDepartmentInfo {
	@Property({ columnType: 'json' })
	info!: any;

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => CompanyDepartment })
	companyDepartment!: CompanyDepartment;

	@Property({ columnType: 'int2' })
	percent!: number;
}
