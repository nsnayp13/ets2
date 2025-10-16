import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { TaskTypeRepository } from './task-type.repository';

@Entity({ schema: 'mngr', tableName: 'task_entity_type', repository: () => TaskTypeRepository })
export class TaskTypeEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255, nullable: true })
	type?: string;
}
