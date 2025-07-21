import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { TelegramService } from './telegram.service';
import { BULL_QUEUES } from '@ets/config';

@Processor(BULL_QUEUES.TELEGRAM)
export class TelegramProcessor extends WorkerHost {
	constructor(private telegramService: TelegramService) {
		super();
	}

	process(job: Job): Promise<any> {
		return this.telegramService.bot.telegram.sendMessage(
			this.telegramService.adminId,
			job.data.message,
		);
	}
}
