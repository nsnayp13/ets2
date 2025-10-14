import {
	Collection,
	Entity,
	OneToMany,
	ManyToOne,
	OneToOne,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';

import { DepartmentEntity } from '../entity/department.entity';
import { CallEntity } from '../call/call.entity';
import { ClientResponsibleMonthHistoryEntity } from '../client/client-responsible-report/client-responsible-month-history.entity';
import { PartnerEntity } from '../department/partner.entity';
import { EmployeOnecEntity } from '../entity/employe-onec.entity';
import { UserExtEntity } from '../user-ext/user-ext.entity';

@Entity({ schema: 'mngr', tableName: 'user' })
export class UserEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 30, nullable: true })
	name?: string | null;

	@Property({ length: 30, nullable: true })
	secondName?: string | null;

	@Property({ length: 30, nullable: true })
	lastName?: string | null;

	@Property({ default: true })
	active?: boolean = true;

	@Property({ nullable: true, fieldName: 'customer_id' })
	customerId: number | null;

	@OneToMany(() => DepartmentEntity, department => department.userHead)
	departmentsHead = new Collection<DepartmentEntity>(this);

	@ManyToOne({ entity: () => DepartmentEntity, nullable: true, fieldName: 'department_id' })
	department: DepartmentEntity | null;

	@OneToMany(() => CallEntity, product => product.user)
	calls = new Collection<CallEntity>(this);

	@OneToMany(() => ClientResponsibleMonthHistoryEntity, product => product.user)
	clientResponsibleMonthHistory = new Collection<ClientResponsibleMonthHistoryEntity>(this);

	@ManyToOne({ entity: () => PartnerEntity, nullable: true, fieldName: 'partner_id' })
	partner: PartnerEntity | null;

	@Property({ length: 100, nullable: true })
	email?: string | null;

	@Property({ length: 30, nullable: true })
	phoneWork?: string | null;

	@Property({ default: false, nullable: false })
	showInListManager?: boolean = false;

	@Property({ default: false, nullable: false })
	showInMonitor?: boolean = false;

	@Property({ default: false, nullable: false })
	isFake = false;

	@OneToOne(() => EmployeOnecEntity, employeOnec => employeOnec.user, { nullable: true })
	employeOnec?: EmployeOnecEntity | null;

	@OneToMany(() => UserExtEntity, userExt => userExt.user, { orphanRemoval: true })
	userExts = new Collection<UserExtEntity>(this);
}
