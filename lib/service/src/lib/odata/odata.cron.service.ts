import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES, PROCESS_NAMES } from '@ets/config';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class OdataCronService {
	private readonly logger = new Logger(OdataCronService.name);

	constructor(@InjectQueue(BULL_QUEUES.ONE_S) private oneSQueue: Queue) {}

	@Cron(CronExpression.EVERY_5_SECONDS)
	async scheduleSync() {
		const hasPendingJobs = await this.hasPendingJobsForName(PROCESS_NAMES.ADD_REGISTER_TASKS);

		if (!hasPendingJobs) {
			await this.oneSQueue.add(PROCESS_NAMES.ADD_REGISTER_TASKS, {});
			this.logger.log(`Task ${PROCESS_NAMES.ADD_REGISTER_TASKS} added to queue`);
		} else {
			this.logger.warn('Pending jobs exist. Skipping task addition');
		}
	}

	private async hasPendingJobsForName(jobName: string): Promise<boolean> {
		const jobs = await this.oneSQueue.getJobs(['waiting', 'delayed']);

		const matchingJobs = jobs.filter(job => job.name === jobName);

		return matchingJobs.length > 0;
	}
}
