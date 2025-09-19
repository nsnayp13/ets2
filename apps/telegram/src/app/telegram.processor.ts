import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { TelegramService } from './telegram.service';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { UserTgEntity } from '@ets/service';

export interface TelegramMessage {
	userId: number;
	content: string;
}

@Processor(BULL_QUEUES.TELEGRAM)
export class TelegramProcessor extends WorkerHost {
	private readonly logger = new Logger(TelegramProcessor.name);

	constructor(
		private telegramService: TelegramService,
		private em: EntityManager,
	) {
		super();
	}

	@CreateRequestContext()
	process(job: Job<any>): Promise<any> {
		return this.sendNotification(job);
	}

	async sendNotification(job: Job<TelegramMessage>): Promise<void> {
		const payload = job.data;
		const tgAccounts = await this.em
			.getRepository(UserTgEntity)
			.find({ user: { active: true, id: payload.userId } });
		for await (const account of tgAccounts) {
			await this.telegramService.bot.telegram.sendMessage(account.tgid, payload.content, {
				parse_mode: 'HTML',
			});
		}
	}
}
