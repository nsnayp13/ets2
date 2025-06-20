import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { Role } from './Role';
import { User_App } from './User_App';

@Entity({ schema: 'app' })
@Unique({ name: 'user_role_idx1', properties: ['role', 'user'] })
export class UserRole {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => User_App })
	user!: User_App;

	@ManyToOne({ entity: () => Role })
	role!: Role;
}
