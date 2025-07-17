import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { TaskService, HitService, ClientService, ClientStatService } from '@ets/service';

function dateStart(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

@Processor(BULL_QUEUES.Events)
export class HitProcessor extends WorkerHost {
	private logger = new Logger(HitProcessor.name);

	constructor(
		private taskService: TaskService,
		private hitService: HitService,
		private clientService: ClientService,
		private clientStatService: ClientStatService,
		private em: EntityManager,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		if (job.name === 'hit') {
			this.logger.debug('hit', job.data);
			const hitRepo = this.hitService.getRepo();
			const hit = await hitRepo.findOneOrFail({ id: job.data.payload.id });
			const task = await this.taskService.processHitStock(hit);

			// --- Статистика ---
			const client = await this.clientService.getCompanyDepartment(hit.account);
			const bestOffer = await this.hitService.getBestHitOffer(hit);
			if (client && bestOffer && bestOffer.srok === 0 && bestOffer.price) {
				await this.clientStatService.addHitStat(
					client,
					dateStart(hit.dateCreate),
					bestOffer.price,
				);
			}

			return {
				task,
			};
		}
	}
}
