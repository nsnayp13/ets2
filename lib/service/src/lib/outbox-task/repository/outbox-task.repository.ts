import { EntityRepository, wrap } from '@mikro-orm/postgresql';
import { OutboxTaskEntity } from '../domain/outbox-task.entity';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OutboxTaskRepository extends EntityRepository<OutboxTaskEntity> {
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
		const qb = this.em.createQueryBuilder(OutboxTaskEntity, 'o');

		const result = await qb
			.select(['max(o.dateCreate) as latestDate'])
			.execute<{ latestDate: Date | null }[]>();

		return result?.[0]?.latestDate ? new Date(result[0].latestDate) : null;
	}

	async createBatch(tasks: Partial<OutboxTaskEntity>[]): Promise<void> {
		const entities = tasks.map(task => this.em.create(OutboxTaskEntity, task));
		await this.em.persistAndFlush(entities);
	}
}
