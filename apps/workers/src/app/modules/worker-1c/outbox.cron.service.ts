import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { WORKERS_PROCESS_NAMES } from '../../shared/enums/process-names.enum';

/**
 * @deprecated
 * Получения данных из 1С теперь по событиям, которые отправляет сама 1С
 * Схема будет с outbox но outbox будет формироваться в eventController
 **/
@Injectable()
export class OutboxCronService implements OnModuleInit {
	private readonly logger = new Logger(OutboxCronService.name);

	constructor(@InjectQueue(BULL_QUEUES.ONE_S) private oneSQueue: Queue) {}

	onModuleInit() {
		this.logger.log('OutboxCronService инициализирован. Кроны активны.');
	}

	//@Cron(CronExpression.EVERY_SECOND)
	async getNewOutboxTasks() {
		const hasPendingJobs = await this.hasPendingJobsForName(
			WORKERS_PROCESS_NAMES.GET_NEW_TASKS,
		);

		if (!hasPendingJobs) {
			try {
				await this.oneSQueue.add(WORKERS_PROCESS_NAMES.GET_NEW_TASKS, {});
				this.logger.log(`Task ${WORKERS_PROCESS_NAMES.GET_NEW_TASKS} added to queue`);
			} catch (error) {
				this.logger.error(
					`Ошибка добавления ${WORKERS_PROCESS_NAMES.GET_NEW_TASKS} в очередь: ${(error as Error).message}`,
					(error as Error).stack,
				);
			}
		} else {
			this.logger.warn('Pending jobs exist. Skipping task addition');
		}
	}

	//@Cron(CronExpression.EVERY_5_SECONDS)
	async scheduleSync() {
		const hasPendingJobs = await this.hasPendingJobsForName(
			WORKERS_PROCESS_NAMES.ADD_REGISTER_TASKS,
		);

		if (!hasPendingJobs) {
			try {
				await this.oneSQueue.add(WORKERS_PROCESS_NAMES.ADD_REGISTER_TASKS, {});
				this.logger.log(`Task ${WORKERS_PROCESS_NAMES.ADD_REGISTER_TASKS} added to queue`);
			} catch (error) {
				this.logger.error(
					`Ошибка добавления ${WORKERS_PROCESS_NAMES.ADD_REGISTER_TASKS} в очередь: ${(error as Error).message}`,
					(error as Error).stack,
				);
			}
		} else {
			this.logger.warn('Pending jobs exist. Skipping task addition');
		}
	}

	private async hasPendingJobsForName(jobName: string): Promise<boolean> {
		try {
			const jobs = await this.oneSQueue.getJobs([
				'wait',
				'waiting',
				'delayed',
				'active',
				'waiting-children',
				'prioritized',
			]);

			const matchingJobs = jobs.filter(job => job.name === jobName);
			this.logger.debug(`Найдено ожидающих джобов для ${jobName}: ${matchingJobs.length}`);

			return matchingJobs.length > 0;
		} catch (error) {
			this.logger.error(
				`Ошибка проверки ожиданий джобов для ${jobName}: ${(error as Error).message}`,
				(error as Error).stack,
			);
			return false;
		}
	}
}
