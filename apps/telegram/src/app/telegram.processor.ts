import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { TelegramService } from './telegram.service';

@Processor('TELEGRAM')
export class TelegramProcessor extends WorkerHost {
	constructor(private telegramService: TelegramService) {
		super();
	}

	process(job: Job, token: string | undefined): Promise<any> {
		return this.telegramService.bot.telegram.sendMessage(
			this.telegramService.adminId,
			job.data.message,
		);
	}
}
