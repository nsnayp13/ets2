import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ComponentEntity } from './component.entity';

@Entity({ schema: 'membership', tableName: 'rule' })
export class RuleEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 50 })
	name!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@ManyToOne({ entity: () => ComponentEntity })
	component!: ComponentEntity;
}
