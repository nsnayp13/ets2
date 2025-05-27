import { Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { ModuleEntity } from './module.entity';
import { ComponentRoleEntity } from './component-role.entity';
import { UserRoleEntity } from './user-role.entity';

@Entity({ schema: 'membership', tableName: 'role' })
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

	@OneToMany(() => UserRoleEntity, product => product.role)
	roleUsers = new Collection<UserRoleEntity>(this);
}
