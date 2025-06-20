import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { EntityParam } from './EntityParam';

@Entity()
export class EntityParamList {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255 })
	name!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@ManyToOne({ entity: () => EntityParam })
	entityParam!: EntityParam;
}
