import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ComponentEntity } from './component.entity';
import { RoleEntity } from './role.entity';

@Entity({ schema: 'membership', tableName: 'component_role' })
export class ComponentRoleEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => ComponentEntity })
	component!: ComponentEntity;

	@ManyToOne({ entity: () => RoleEntity })
	role!: RoleEntity;

	@Property({ default: false })
	read = false;

	@Property({ default: false })
	write = false;

	@Property({ columnType: 'text', nullable: true })
	description?: string;
}
