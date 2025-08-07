import { Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { AccountService, EventDto, TaskService } from '@ets/service';
import { Job } from 'bullmq';
import { Process } from '@nestjs/bull';

@Processor(BULL_QUEUES.ACCOUNT)
export class AccountProcessor extends WorkerHost {
	private logger = new Logger(AccountProcessor.name);

	constructor(
		private em: EntityManager,
		private readonly taskService: TaskService,
		private readonly accountService: AccountService,
	) {
		super();
	}

	@Process('registration')
	@CreateRequestContext()
	async process(job: Job<EventDto | { payload: { accountId: number } }>) {
		const eventDto = job.data;
		const accountId = eventDto.payload.accountId;
		this.logger.log(`Processing account registration for ID: ${accountId}`);

		try {
			const [responsible, customer] = await Promise.all([
				this.accountService.assignResponsible(accountId),
				this.accountService.findById(accountId),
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
		} catch (error) {
			this.logger.error(
				`Error processing account ${accountId}: ${error.message}`,
				error.stack,
			);
			throw error;
		}
	}
}
