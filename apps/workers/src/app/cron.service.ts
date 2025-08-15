import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/postgresql';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ClientResponsibleMonthHistoryService } from '@ets/service';

@Injectable()
export class CronService {
	private logger = new Logger(CronService.name);

	constructor(
		private em: EntityManager,
		@InjectQueue(BULL_QUEUES.LOYALTY) private loyaltyQueue: Queue,
		@InjectQueue(BULL_QUEUES.OZON) private ozonQueue: Queue,
		private clientResponsibleMonthHistoryService: ClientResponsibleMonthHistoryService,
	) {}

	@Cron(CronExpression.EVERY_HOUR)
	@CreateRequestContext()
	async addLoyaltyTask() {
		this.loyaltyQueue.add('ADD_ENABLE_REWARDS_TODAY', null, {
			removeOnComplete: { count: 100 },
		});
	}

	@Cron(CronExpression.EVERY_HOUR)
	@CreateRequestContext()
	async addOzonTask() {
		this.logger.debug('addOzonTask');
		this.ozonQueue.add('ADD_REWARDS_TODAY', null, {
			removeOnComplete: { count: 100 },
		});
	}

	@Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
	@CreateRequestContext()
	async addPlans() {
		await this.clientResponsibleMonthHistoryService.getData();
		await this.clientResponsibleMonthHistoryService.addPlans();
	}

	@Cron(CronExpression.EVERY_HOUR)
	@CreateRequestContext()
	async updateReports() {
		await this.clientResponsibleMonthHistoryService.updateReports();
	}
}
