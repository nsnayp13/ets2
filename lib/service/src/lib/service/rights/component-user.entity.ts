import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ComponentEntity } from './component.entity';
import { UserEntity } from '../user/user.entity';

@Entity({ schema: 'membership', tableName: 'component_user' })
export class ComponentUserEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => ComponentEntity })
	component!: ComponentEntity;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ default: false })
	read = false;

	@Property({ default: false })
	write = false;

	@Property({ columnType: 'text', nullable: true })
	description?: string;
}
