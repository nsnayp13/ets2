import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { Role_Membership } from './Role_Membership';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'membership', tableName: 'user_role' })
@Unique({ name: 'user_role_idx', properties: ['user', 'role'] })
export class UserRole_Membership {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@ManyToOne({ entity: () => Role_Membership })
	role!: Role_Membership;
}
