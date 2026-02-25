import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';
import { TaskEntity } from './task.entity';
import { TaskCommentRepository } from './task-comment.repository';

/**
 * Комментарий к задаче (mngr.task_comment).
 * Соответствует siteapi App\Entity\Mngr\TaskComment.
 */
@Entity({
	schema: 'mngr',
	tableName: 'task_comment',
	repository: () => TaskCommentRepository,
})
export class TaskCommentEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ columnType: 'text', nullable: true })
	text?: string | null;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'date_create' })
	dateCreate!: Date;

	@ManyToOne({ entity: () => UserEntity, fieldName: 'user_id' })
	user!: UserEntity;

	@ManyToOne({ entity: () => TaskEntity, fieldName: 'task_id' })
	task!: TaskEntity;
}
