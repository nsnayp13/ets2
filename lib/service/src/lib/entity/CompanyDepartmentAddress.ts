import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { AddressData } from './AddressData';
import { CompanyDepartment } from './CompanyDepartment';

@Entity({ schema: 'cstmr' })
@Unique({
	name: 'company_department_address_company_department_id_address_id_key',
	properties: ['companyDepartment', 'address'],
})
export class CompanyDepartmentAddress {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => CompanyDepartment })
	companyDepartment!: CompanyDepartment;

	@ManyToOne({ entity: () => AddressData })
	address!: AddressData;
}
