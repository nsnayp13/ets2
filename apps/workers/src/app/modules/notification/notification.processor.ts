import { Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';

export interface EmailMessage {
	email: string;
	title: string;
	content: string;
}

@Processor(BULL_QUEUES.NOTIFICATIONS)
export class NotificationProcessor extends WorkerHost {
	private readonly logger = new Logger(NotificationProcessor.name);

	constructor(
		private readonly mailerService: MailerService,
		private em: EntityManager,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job<any>) {
		switch (job.name) {
			case 'account_registration_email':
				return this.processAccountRegistrationEmail(job);
			default:
				throw new Error(`Unknown job type: ${job.name}`);
		}
	}

	async processAccountRegistrationEmail(job: Job<EmailMessage>): Promise<void> {
		const payload = job.data;
		this.logger.log(`Job ${job.name}: sending email to ${payload.email}`);

		try {
			await this.mailerService.sendMail({
				to: payload.email,
				subject: payload.title,
				html: payload.content,
			});
			this.logger.log(`Email sent successfully to ${payload.email}`);
		} catch (error) {
			this.logger.error(
				`Failed to send email to ${payload.email}: ${error.message}`,
				error.stack,
			);
			throw error;
		}
	}
}
