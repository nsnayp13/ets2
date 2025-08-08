import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PROCESS_NAMES } from './enums/process-names.enum';

@Injectable()
export class OutboxCronService {
	private readonly logger = new Logger(OutboxCronService.name);

	constructor(@InjectQueue(BULL_QUEUES.ONE_S) private oneSQueue: Queue) {}

	@Cron(CronExpression.EVERY_SECOND)
	async getNewOutboxTasks() {
		const hasPendingJobs = await this.hasPendingJobsForName(PROCESS_NAMES.GET_NEW_TASKS);

		if (!hasPendingJobs) {
			await this.oneSQueue.add(
				PROCESS_NAMES.GET_NEW_TASKS,
				{},
				{
					removeOnComplete: 1,
					removeOnFail: 50,
				},
			);
			this.logger.log(`Task ${PROCESS_NAMES.GET_NEW_TASKS} added to queue`);
		} else {
			this.logger.warn('Pending jobs exist. Skipping task addition');
		}
	}

	@Cron(CronExpression.EVERY_5_SECONDS)
	async scheduleSync() {
		const hasPendingJobs = await this.hasPendingJobsForName(PROCESS_NAMES.ADD_REGISTER_TASKS);

		if (!hasPendingJobs) {
			await this.oneSQueue.add(
				PROCESS_NAMES.ADD_REGISTER_TASKS,
				{},
				{
					removeOnComplete: 1,
					removeOnFail: 50,
				},
			);
			this.logger.log(`Task ${PROCESS_NAMES.ADD_REGISTER_TASKS} added to queue`);
		} else {
			this.logger.warn('Pending jobs exist. Skipping task addition');
		}
	}

	private async hasPendingJobsForName(jobName: string): Promise<boolean> {
		const jobs = await this.oneSQueue.getJobs(['waiting', 'delayed']);

		const matchingJobs = jobs.filter(job => job.name === jobName);
		this.logger.debug(`Найдено ожидающих джобов для ${jobName}: ${matchingJobs.length}`);

		return matchingJobs.length > 0;
	}
}
