import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { OutboxTaskEntity } from './domain/outbox-task.entity';
import { OutboxTaskRepository } from './repository/outbox-task.repository';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable()
export class OutboxTaskService {
	constructor(
		@InjectRepository(OutboxTaskEntity)
		private outboxTaskRepository: OutboxTaskRepository,
		private readonly em: EntityManager,
	) {}
	async createOutboxTask(name: string, date: Date, identityJson: object): Promise<void> {
		const newTask = new OutboxTaskEntity();
		newTask.name = name;
		newTask.dateCreate = date;
		newTask.identityJson = identityJson;
		await this.outboxTaskRepository.save(newTask);
	}

	async createBatch(tasks: Partial<OutboxTaskEntity>[]): Promise<void> {
		await this.outboxTaskRepository.createBatch(tasks);
	}

	async getLastDateOfTask(): Promise<Date | null> {
		return this.outboxTaskRepository.getLastRecordDate();
	}
}
