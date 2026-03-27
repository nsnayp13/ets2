import { Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_QUEUES, WORKERS_PROCESS_NAMES } from '@ets/config';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';

export interface EmailMessage {
	email: string;
	title: string;
	content: string;
}

export interface WelcomeEmailMessage extends EmailMessage {
	password: string;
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
			case WORKERS_PROCESS_NAMES.ACCOUNT_REGISTRATION_EMAIL:
			case WORKERS_PROCESS_NAMES.REFUND_REQUEST_EMAIL:
				return this.processAccountRegistrationEmail(job);
			case WORKERS_PROCESS_NAMES.EMAIL_VERIFICATION_CODE:
				return this.processEmailVerificationCode(job);
			case WORKERS_PROCESS_NAMES.WELCOME_EMAIL_WITH_PASSWORD:
				return this.processWelcomeEmailWithPassword(job);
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

	async processEmailVerificationCode(job: Job<EmailMessage>): Promise<void> {
		const payload = job.data;
		this.logger.log(`Job ${job.name}: sending verification code to ${payload.email}`);

		try {
			await this.mailerService.sendMail({
				to: payload.email,
				subject: payload.title,
				html: payload.content,
			});
			this.logger.log(`Verification code sent successfully to ${payload.email}`);
		} catch (error) {
			this.logger.error(
				`Failed to send verification code to ${payload.email}: ${error.message}`,
				error.stack,
			);
			throw error;
		}
	}

	async processWelcomeEmailWithPassword(job: Job<WelcomeEmailMessage>): Promise<void> {
		const payload = job.data;
		this.logger.log(`Job ${job.name}: sending welcome email with password to ${payload.email}`);

		try {
			await this.mailerService.sendMail({
				to: payload.email,
				subject: payload.title,
				html: payload.content,
			});
			this.logger.log(`Welcome email sent successfully to ${payload.email}`);
		} catch (error) {
			this.logger.error(
				`Failed to send welcome email to ${payload.email}: ${error.message}`,
				error.stack,
			);
			throw error;
		}
	}
}
