import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'cstmr' })
export class CompanyDepartmentUserRate {
	[OptionalProps]?: 'companyStatus' | 'completless';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => UserEntity, ref: true })
	author!: Ref<UserEntity>;

	@ManyToOne({ entity: () => UserEntity, ref: true })
	user!: Ref<UserEntity>;

	@ManyToOne({ entity: () => CompanyDepartment, ref: true })
	companyDepartment!: Ref<CompanyDepartment>;

	@Property({ columnType: 'text', nullable: true })
	comment1?: string;
	@Property({ columnType: 'text', nullable: true })
	comment2?: string;
	@Property({ columnType: 'text', nullable: true })
	comment3?: string;
	@Property({ columnType: 'text', nullable: true })
	comment4?: string;
	@Property({ columnType: 'text', nullable: true })
	comment5?: string;

	@Property({ columnType: 'int2', nullable: true })
	rate1?: number;
	@Property({ columnType: 'int2', nullable: true })
	rate2?: number;
	@Property({ columnType: 'int2', nullable: true })
	rate3?: number;
	@Property({ columnType: 'int2', nullable: true })
	rate4?: number;
	@Property({ columnType: 'int2', nullable: true })
	rate5?: number;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;
}
