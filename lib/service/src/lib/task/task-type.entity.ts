import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'mngr', tableName: 'task_entity_type' })
export class TaskTypeEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255, nullable: true })
	type?: string;
}
