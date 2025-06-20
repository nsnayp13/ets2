import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Task } from './Task';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'mngr' })
export class TaskComment {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ columnType: 'text', nullable: true })
	text?: string;

	@ManyToOne({ entity: () => UserEntity, nullable: true, index: 'fki_fkey_user_id_mngr' })
	user?: UserEntity;

	@Property({ length: 6, nullable: true, defaultRaw: 'now()' })
	dateCreate?: Date;

	@ManyToOne({ entity: () => Task, nullable: true, index: 'fki_fkey_task_id_mngr' })
	task?: Task;

	// @Property({ columnType: 'text', nullable: true })
	// text222?: string;
}
