import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { RoleEntity } from './role.entity';
import { UserEntity } from '../user/user.entity';

@Entity({ schema: 'membership', tableName: 'user_role' })
export class UserRoleEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@ManyToOne({ entity: () => RoleEntity })
	role!: RoleEntity;
}
