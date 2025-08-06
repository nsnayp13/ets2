import { Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';

@Processor(BULL_QUEUES.YADIRECT)
export class AccountProcessor extends WorkerHost {
	private logger = new Logger(AccountProcessor.name);

	constructor(private em: EntityManager) {
		super();
	}

	@CreateRequestContext()
	async process() {
		//aa
	}
}
