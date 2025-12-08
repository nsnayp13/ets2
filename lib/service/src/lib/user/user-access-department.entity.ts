import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { UserEntity } from './user.entity';
import { DepartmentEntity } from '../department/department.entity';

@Entity({ schema: 'membership', tableName: 'user_access_department_site' })
export class UserAccessDepartmentEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity, fieldName: 'user_id' })
	user!: UserEntity;

	@ManyToOne({ entity: () => DepartmentEntity, fieldName: 'department_id' })
	department!: DepartmentEntity;
}
