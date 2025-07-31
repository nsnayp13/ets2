import { EntityManager, EntityRepository, wrap } from '@mikro-orm/postgresql';
import { OutboxTaskEntity } from '../domain/outbox-task.entity';
import { Injectable } from '@nestjs/common';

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

	async getLastRecordDate(): Promise<Date | null> {
		const connection = this.em.getConnection();
		const result = await connection.execute(
			'SELECT MAX(date_create) as "latestDate" FROM outbox_tasks',
		);

		return result[0]?.latestDate ? new Date(result[0].latestDate) : null;
	}

	async createBatch1(tasks: Partial<OutboxTaskEntity>[]): Promise<void> {
		const entities = tasks.map(task => {
			const entity = new OutboxTaskEntity();
			wrap(entity).assign(task);
			return entity;
		});

		await this.em.persistAndFlush(entities);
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
}
