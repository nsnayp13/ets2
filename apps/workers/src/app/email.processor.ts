import { Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

export interface EmailMessage {
	email: string;
	title: string;
	content: string;
}

@Processor(BULL_QUEUES.NOTIFICATIONS)
export class EmailProcessor extends WorkerHost {
	private readonly logger = new Logger(EmailProcessor.name);

	constructor(private readonly mailerService: MailerService) {
		super();
	}

	async process(job: Job<EmailMessage>): Promise<void> {
		const payload = job.data;
		this.logger.log(`Job ${job.name}: sending email to ${payload.email}`);
		await this.mailerService.sendMail({
			to: payload.email,
			subject: payload.title,
			html: payload.content,
		});
	}
}
