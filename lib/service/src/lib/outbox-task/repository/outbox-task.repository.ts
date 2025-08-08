import { EntityManager, EntityRepository, wrap } from '@mikro-orm/postgresql';
import { OutboxTaskEntity } from '../domain/outbox-task.entity';
import { Injectable } from '@nestjs/common';
import { OUTBOX_TASK_STATUS } from '../domain/enums/status.enum';

@Injectable()
export class OutboxTaskRepository extends EntityRepository<OutboxTaskEntity> {
	constructor(em: EntityManager) {
		super(em, OutboxTaskEntity);
	}
	async save(entity: OutboxTaskEntity): Promise<OutboxTaskEntity> {
		if (entity.id) {
			const existing = await this.em.findOne(OutboxTaskEntity, entity.id);
			if (existing) {
				wrap(existing).assign(entity);
				await this.em.flush();
				return existing;
			}
		}
		await this.em.persistAndFlush(entity);
		return entity;
	}

	async createBatch(tasks: Partial<OutboxTaskEntity>[]): Promise<void> {
		const entities = tasks.map(task => {
			const entity = new OutboxTaskEntity();
			entity.name = task.name;
			entity.dateCreate = task.dateCreate;

			entity.identityJson = task.identityJson ? { ...task.identityJson } : null;

			return entity;
		});

		await this.em.persistAndFlush(entities);
	}

	async getLastRecordDate(): Promise<Date | null> {
		const connection = this.em.getConnection();
		const result = await connection.execute(
			'SELECT MAX(date_create) as "latestDate" FROM outbox_tasks',
		);

		return result[0]?.latestDate ? new Date(result[0].latestDate) : null;
	}

	async getIdsAndIdentityJsonsOfNewTasks(): Promise<{ id: number; identityJson: object }[]> {
		const results = await this.em
			.createQueryBuilder(OutboxTaskEntity, 'task')
			.select(['task.id', 'task.identityJson'])
			.where({ status: OUTBOX_TASK_STATUS.NEW })
			.execute('all');

		return results.map(row => ({
			id: row.id,
			identityJson: row.identityJson,
		}));
	}

	async getIdsOfProcessTasks(): Promise<number[]> {
		const results = await this.em
			.createQueryBuilder(OutboxTaskEntity, 'task')
			.select('task.id')
			.where({ status: OUTBOX_TASK_STATUS.PROCESS })
			.execute('all');

		return results.map(row => row.id);
	}

	async markAsProcessing(ids: number[]): Promise<number> {
		console.warn('markAsProcessing');
		if (!ids.length) return 0;

		const now = new Date();

		const count = await this.em.nativeUpdate(
			OutboxTaskEntity,
			{
				id: { $in: ids },
				status: OUTBOX_TASK_STATUS.NEW,
			},
			{
				status: OUTBOX_TASK_STATUS.PROCESS,
				dateProcessed: now,
			},
		);

		if (count !== ids.length) {
			console.log(
				`Updated ${count} of ${ids.length} tasks. Some tasks were already processed.`,
			);
		}

		return count;
	}

	async markAsDone(ids: number[]): Promise<number> {
		if (!ids.length) return 0;

		const now = new Date();

		const count = await this.em.nativeUpdate(
			OutboxTaskEntity,
			{
				id: { $in: ids },
				status: OUTBOX_TASK_STATUS.PROCESS,
			},
			{
				status: OUTBOX_TASK_STATUS.DONE,
				dateDone: now,
			},
		);

		if (count !== ids.length) {
			console.log(`Updated ${count} of ${ids.length} tasks. Some tasks were already done.`);
		}

		return count;
	}
}
