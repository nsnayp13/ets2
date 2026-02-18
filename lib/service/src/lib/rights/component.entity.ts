import { Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { ModuleEntity } from './module.entity';
import { ComponentRoleEntity } from './component-role.entity';
import { ComponentUserEntity } from './component-user.entity';
import { ComponentRepository } from './component.repository';

@Entity({ schema: 'membership', tableName: 'component', repository: () => ComponentRepository })
export class ComponentEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 50 })
	name!: string;

	@Property({ columnType: 'text', nullable: true })
	desc?: string;

	@ManyToOne({ entity: () => ModuleEntity })
	module!: ModuleEntity;

	@Property({ columnType: 'text', nullable: true })
	title?: string;

	@OneToMany(() => ComponentRoleEntity, product => product.component)
	roleComponents = new Collection<ComponentRoleEntity>(this);

	@OneToMany(() => ComponentUserEntity, product => product.component)
	userComponents = new Collection<ComponentUserEntity>(this);
}

// Экспортируем тип для использования в других местах
export type { ComponentFilterType } from './component.types';
