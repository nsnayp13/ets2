import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/postgresql';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ClientResponsibleMonthHistoryService, UserEntity } from '@ets/service';

@Injectable()
export class CronService {
	private logger = new Logger(CronService.name);

	constructor(
		private em: EntityManager,
		@InjectQueue(BULL_QUEUES.LOYALTY) private loyaltyQueue: Queue,
		@InjectQueue(BULL_QUEUES.OZON) private ozonQueue: Queue,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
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

	@Cron(CronExpression.EVERY_10_MINUTES)
	@CreateRequestContext()
	async syncBitrixUsers() {
		try {
			this.logger.log('Starting Bitrix24 user sync...');

			// Получаем пользователей без bitrixId
			const usersWithoutBitrixId = await this.em.getRepository(UserEntity).find({
				$or: [{ bitrixId: null }, { bitrixId: '' }],
				email: { $ne: null },
			});

			this.logger.log(`Found ${usersWithoutBitrixId.length} users without bitrixId`);

			if (usersWithoutBitrixId.length === 0) {
				this.logger.log('No users to sync');
				return;
			}

			// Добавляем задачи для синхронизации каждого пользователя с rate limiting
			for (let i = 0; i < usersWithoutBitrixId.length; i++) {
				const user = usersWithoutBitrixId[i];
				await this.bitrixQueue.add(
					'syncUserByEmail',
					{
						userId: user.id,
						email: user.email,
					},
					{
						removeOnComplete: { count: 100 },
						removeOnFail: { count: 50 },
						delay: i * 1000, // Задержка 1 секунда между задачами для rate limiting
						attempts: 3, // Повторные попытки при ошибке
						backoff: {
							type: 'exponential',
							delay: 5000, // Начальная задержка 5 секунд, затем экспоненциально растет
						},
					},
				);
			}

			this.logger.log(
				`Successfully added ${usersWithoutBitrixId.length} sync tasks to queue`,
			);
		} catch (error) {
			this.logger.error('Error in syncBitrixUsers:', error);
		}
	}
}
