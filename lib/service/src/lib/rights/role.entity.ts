import {
	Collection,
	Entity,
	ManyToOne,
	ManyToMany,
	OneToMany,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';
import { ModuleEntity } from './module.entity';
import { ComponentRoleEntity } from './component-role.entity';
import { UserRoleEntity } from './user-role.entity';
import { UserEntity } from '../user/user.entity';
import { RoleRepository } from './role.repository';

@Entity({ schema: 'membership', tableName: 'role', repository: () => RoleRepository })
export class RoleEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 50 })
	name!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ length: 50, nullable: true })
	title?: string;

	@ManyToOne({ entity: () => ModuleEntity })
	module!: ModuleEntity;

	@Property({ nullable: true })
	priority?: number;

	@OneToMany(() => ComponentRoleEntity, product => product.role)
	roleComponents = new Collection<ComponentRoleEntity>(this);

	@ManyToMany({
		entity: () => UserEntity,
		pivotEntity: () => UserRoleEntity,
		inversedBy: 'roles',
	})
	users = new Collection<UserEntity>(this);
}
