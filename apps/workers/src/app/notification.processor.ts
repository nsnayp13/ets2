import { Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { TelegramService, UserTgEntity } from '@ets/service';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';

export interface EmailMessage {
	email: string;
	title: string;
	content: string;
}

export interface TelegramMessage {
	userId: number; //UserEntity.id
	content: string;
}

@Processor(BULL_QUEUES.NOTIFICATIONS)
export class NotificationProcessor extends WorkerHost {
	private readonly logger = new Logger(NotificationProcessor.name);

	constructor(
		private readonly mailerService: MailerService,
		private telegramService: TelegramService,
		private em: EntityManager,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job<any>) {
		switch (job.name) {
			case 'account_registration_email':
				return this.processAccountRegistrationEmail(job);
			case 'telegram':
				return this.telegram(job);
			default:
				throw new Error(`Unknown job type: ${job.name}`);
		}
	}

	async processAccountRegistrationEmail(job: Job<EmailMessage>): Promise<void> {
		const payload = job.data;
		this.logger.log(`Job ${job.name}: sending email to ${payload.email}`);
		await this.mailerService.sendMail({
			to: payload.email,
			subject: payload.title,
			html: payload.content,
		});
	}

	async telegram(job: Job<TelegramMessage>): Promise<void> {
		const payload = job.data;
		this.logger.log(`Job ${job.name}: sending tg to ${payload.userId}`);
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
