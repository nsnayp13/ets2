import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { AvitoService } from '@ets/service';
import { Cron, CronExpression } from '@nestjs/schedule';

@Processor(BULL_QUEUES.AVITO)
export class AvitoProcessor extends WorkerHost {
	private logger = new Logger(AvitoProcessor.name);

	constructor(
		private em: EntityManager,
		private avitoService: AvitoService,
		@InjectQueue(BULL_QUEUES.AVITO) private avitoQ: Queue,
	) {
		super();
	}

	@Cron(CronExpression.EVERY_DAY_AT_9AM)
	addJob() {
		//this.avitoQ.add('makeFile', {});
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		return await this.avitoService.makeFile();
	}
}
