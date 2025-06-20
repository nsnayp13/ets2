import { Entity, ManyToOne, OneToOne, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'cstmr' })
export class CompanyDepartmentAddReport {
	@PrimaryKey({ columnType: 'int8', nullable: true })
	id!: number;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;

	@PrimaryKey({ columnType: 'int8' })
	cityId!: number;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@OneToOne({ entity: () => CompanyDepartment, inversedBy: 'companyDepartmentAddReport' })
	companyDepartment!: CompanyDepartment;
}
