import { Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { AccountRepository, AccountService, TaskService } from '@ets/service';
import { Job } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import type { EmailMessage } from '../notification/notification.processor';
import { WORKERS_PROCESS_NAMES } from '../../shared/enums/process-names.enum';
import { EventInterface } from '../../shared/interfaces/event.interface';

@Processor(BULL_QUEUES.ACCOUNT)
export class AccountProcessor extends WorkerHost {
	private logger = new Logger(AccountProcessor.name);

	constructor(
		private em: EntityManager,
		private readonly taskService: TaskService,
		private readonly accountService: AccountService,
		private readonly accountRepo: AccountRepository,
		@InjectQueue(BULL_QUEUES.NOTIFICATIONS) private readonly notificationsQueue: Queue,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job<EventInterface | { payload: { accountId: number } }>) {
		const eventDto = job.data;
		const accountId = eventDto.payload.accountId;
		this.logger.log(`Processing account registration for ID: ${accountId}`);

		try {
			const [responsible, customer] = await Promise.all([
				this.accountService.assignResponsible(accountId),
				this.accountRepo.findById(accountId),
			]);

			const task = await this.taskService.create(
				`Обработать новую регистрацию на сайте`,
				`На сайте зарегистрирован новый пользователь. Свяжитесь с ним. Телефон: ${customer.phone} E-mail: ${customer.email}`,
				responsible,
				accountId,
				'account_registration',
				2,
				2,
				2,
				null,
			);

			this.logger.log(
				`Task created for responsible ${responsible.id} on account ${accountId}`,
			);
			if (task) {
				await this.em.persistAndFlush(task);
			}

			// Добавляем письмо ответственному (текст из описания задачи)
			const messageContent = task
				? task.content
				: `На сайте зарегистрирован новый пользователь. Свяжитесь с ним. Телефон: ${customer.phone} E-mail: ${customer.email}`;
			const emailPayload: EmailMessage = {
				email: responsible.email,
				title: 'Новая регистрация на сайте',
				content: messageContent,
			};
			await this.notificationsQueue.add(
				WORKERS_PROCESS_NAMES.ACCOUNT_REGISTRATION_EMAIL,
				emailPayload,
				{
					removeOnComplete: { count: 100 },
				},
			);
		} catch (error) {
			this.logger.error(
				`Error processing account ${accountId}: ${error.message}`,
				error.stack,
			);
			throw error;
		}
	}
}
