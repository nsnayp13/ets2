import { Injectable } from '@nestjs/common';
import { EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { OutboxTaskEntity } from './domain/outbox-task.entity';

@Injectable()
export class OutboxTaskService {
	constructor(
		@InjectRepository(OutboxTaskEntity)
		private outboxTaskRepository: EntityRepository<OutboxTaskEntity>,
	) {}
	//async createOutboxTask(): Promise<boolean> {}
}
