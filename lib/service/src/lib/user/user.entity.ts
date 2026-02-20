import {
	Collection,
	Entity,
	OneToMany,
	ManyToOne,
	ManyToMany,
	OneToOne,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';

import { SectionEntity } from '../section/section.entity';
import { CallEntity } from '../call/call.entity';
import { ClientResponsibleMonthHistoryEntity } from '../client/client-responsible-report/client-responsible-month-history.entity';
import { DepartmentEntity } from '../department/department.entity';
import { EmployeOnecEntity } from '../entity/employe-onec.entity';
import { UserExtEntity } from '../user-ext/user-ext.entity';
import { AccountEntity } from '../account/account.entity';
import { UserRoleEntity } from '../rights/user-role.entity';
import { RoleEntity } from '../rights/role.entity';
import { RealizationEntity } from '../realization/realization.entity';
import { UserAccessDepartmentEntity } from './user-access-department.entity';
import { UserRepository } from './user.repository';
import { FileEntity } from '../file/file.entity';

@Entity({ schema: 'mngr', tableName: 'user', repository: () => UserRepository })
export class UserEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 30, nullable: true })
	name?: string | null;

	@Property({ length: 100, nullable: true, fieldName: 'name_1c' })
	name1c?: string | null;

	@Property({ length: 30, nullable: true })
	secondName?: string | null;

	@Property({ length: 30, nullable: true })
	lastName?: string | null;

	@Property({ default: true })
	active?: boolean = true;

	@ManyToOne({ entity: () => DepartmentEntity, nullable: true, fieldName: 'customer_id' })
	account: AccountEntity | null;

	@OneToMany(() => SectionEntity, department => department.userHead)
	departmentsHead = new Collection<SectionEntity>(this);

	@ManyToOne({ entity: () => SectionEntity, nullable: true, fieldName: 'department_id' })
	section: SectionEntity | null;

	@OneToMany(() => CallEntity, product => product.user)
	calls = new Collection<CallEntity>(this);

	@OneToMany(() => ClientResponsibleMonthHistoryEntity, product => product.user)
	clientResponsibleMonthHistory = new Collection<ClientResponsibleMonthHistoryEntity>(this);

	@ManyToOne({ entity: () => DepartmentEntity, nullable: true, fieldName: 'partner_id' })
	department: DepartmentEntity | null;

	@Property({ length: 100, nullable: true })
	email?: string | null;

	@Property({ length: 30, nullable: true })
	phoneWork?: string | null;

	@Property({ default: false, nullable: false })
	showInListManager?: boolean = false;

	@Property({ default: false, nullable: false })
	showInMonitor?: boolean = false;

	@Property({ default: false, nullable: false, fieldName: 'visible_in_contacts' })
	showInContacts?: boolean = false;

	@Property({ default: false, nullable: false })
	isFake = false;

	@Property({ length: 100, nullable: true })
	position?: string | null;

	@Property({ columnType: 'int8', nullable: true })
	bitrixId?: number | null;

	@Property({ type: 'bigint[]', nullable: true, default: null, fieldName: 'phones_linked' })
	phonesLinked: number[] | null = null;

	@OneToOne(() => EmployeOnecEntity, employeOnec => employeOnec.user, { nullable: true })
	employeOnec?: EmployeOnecEntity | null;

	@OneToMany(() => UserExtEntity, userExt => userExt.user, { orphanRemoval: true })
	userExts = new Collection<UserExtEntity>(this);

	@ManyToMany({ entity: () => RoleEntity, pivotEntity: () => UserRoleEntity, mappedBy: 'users' })
	roles = new Collection<RoleEntity>(this);

	@ManyToMany({
		entity: () => DepartmentEntity,
		pivotEntity: () => UserAccessDepartmentEntity,
	})
	accessDepartments = new Collection<DepartmentEntity>(this);

	@OneToMany(() => RealizationEntity, realization => realization.author)
	realizations = new Collection<RealizationEntity>(this);

	@ManyToOne({ entity: () => FileEntity, nullable: true, fieldName: 'photo_file_id' })
	photoFile: FileEntity | null;
}
