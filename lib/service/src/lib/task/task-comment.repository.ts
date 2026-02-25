import { EntityRepository } from '@mikro-orm/postgresql';
import { TaskCommentEntity } from './task-comment.entity';

export class TaskCommentRepository extends EntityRepository<TaskCommentEntity> {
	async findByTaskId(taskId: string): Promise<TaskCommentEntity[]> {
		return this.find(
			{ task: { id: taskId } },
			{ orderBy: { dateCreate: 'ASC' }, populate: ['user'] },
		);
	}
}
