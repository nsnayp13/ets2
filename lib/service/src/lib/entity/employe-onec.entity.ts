import { Entity, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';

@Entity({ schema: 'public', tableName: 'employe_onec' })
export class EmployeOnecEntity {
	@PrimaryKey()
	id!: number;

	@Property({ columnType: 'uuid', nullable: false, fieldName: 'id_one_c' })
	uuid!: string;

	@Property({ length: 255, nullable: false, fieldName: 'full_name' })
	fullName!: string;

	// @Property({ columnType: 'uuid', nullable: true, fieldName: 'user_id_one_c' })
	// uuid?: string | null;

	@Property({ length: 255, nullable: true, fieldName: 'user_onec' })
	userOnec?: string | null;

	@Property({ length: 255, nullable: false })
	organization!: string;

	@Property({ length: 255, nullable: false, fieldName: 'employee_code_onec' })
	employeeCodeOnec!: string;

	@Property({ length: 255, nullable: true, fieldName: 'user_code_onec' })
	userCodeOnec?: string | null;

	@OneToOne(() => UserEntity, { nullable: true, fieldName: 'user_id' })
	user?: UserEntity | null;
}
