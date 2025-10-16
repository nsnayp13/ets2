import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';
import { TaskTypeEntity } from './task-type.entity';
import { TaskRepository } from './task.repository';

@Entity({ schema: 'mngr', tableName: 'task', repository: () => TaskRepository })
export class TaskEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'date_create' })
	dateCreate!: Date;

	@Property({ nullable: true, type: 'timestamptz' })
	dateCreateTz: Date | null;

	@Property({ nullable: true, type: 'timestamptz' })
	dateDeadlineTz: Date | null;

	@Property({ length: 6, nullable: false })
	dateStart!: Date;

	@Property({ length: 6, nullable: true })
	dateDeadline?: Date;

	@Property({ length: 6, nullable: true })
	dateClose?: Date;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'owner_id' })
	owner?: UserEntity;

	@ManyToOne({ entity: () => UserEntity, nullable: false, fieldName: 'user_id' })
	user!: UserEntity;

	@ManyToOne({ entity: () => TaskTypeEntity, nullable: true, fieldName: 'entity_type_id' })
	entityType?: TaskTypeEntity;

	@Property({ columnType: 'int8', nullable: true })
	entityId?: string;

	@Property({ length: 255, nullable: false })
	title!: string;

	@Property({ length: 500, nullable: true })
	shortDescription?: string;

	@Property({ columnType: 'text', nullable: true })
	content?: string;

	@Property({ nullable: false })
	typeId!: number;

	@Property({ length: 6, nullable: false })
	dateWaitEnd!: Date;

	@Property({ columnType: 'int8', nullable: true })
	groupId?: string;

	@Property({ nullable: true })
	priorityId?: number;

	@Property({ nullable: true })
	forEveryClient?: boolean;

	@Property({ length: 100, nullable: true })
	type?: string;
}
