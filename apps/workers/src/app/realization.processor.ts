import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { RealizationService, LoyaltyService } from '@ets/service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

/**
 *  @deprecated
 * */
@Processor(BULL_QUEUES.REALIZATIONS)
export class RealizationProcessor extends WorkerHost {
	private logger = new Logger(RealizationProcessor.name);

	constructor(
		private em: EntityManager,
		private realizationService: RealizationService,
		private loyaltyService: LoyaltyService,
		@InjectQueue(BULL_QUEUES.REALIZATIONS) private realsQueue: Queue,
		@InjectQueue(BULL_QUEUES.LOYALTY) private bonusQueue: Queue,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		try {
			switch (job.name) {
				case 'realization':
					return await this.handleRealizationCreated(job.data);
				case 'REALIZATION.CHECK_PAID':
					return await this.handleRealizationPaidCheck(job.data);
				default:
					throw new Error(`Неизвестный тип задачи: ${job.name}`);
			}
		} catch (error) {
			this.logger.error(`Error processing job ${job.name}:`, error);
			throw error;
		}
	}

	/**
	 * Обрабатывает создание новой реализации
	 */
	private async handleRealizationCreated(data: { payload: { name: string } }) {
		const { payload } = data;
		const realization = await this.realizationService.findByDocName(payload.name);

		if (!realization) {
			this.logger.warn(`Realization not found: ${payload.name}`);
			throw new Error('realization not found');
		}

		// Создаем отложенную задачу для проверки оплаты
		const childJob = await this.realsQueue.add(
			'REALIZATION.CHECK_PAID',
			{ realizationId: realization.id },
			{
				removeOnComplete: true,
				attempts: 1000,
				backoff: {
					type: 'exponential',
					delay: 1000 * 60 * 60 * 3, // 3h
				},
			},
		);

		// Проверяем программу лояльности
		const loyalty = await this.loyaltyService.getLoyaltyByFilter({
			realizationId: realization.id,
		});

		if (loyalty && loyalty.enabled) {
			await this.bonusQueue.add(
				'BONUS.ADD_REWARD',
				{ loyaltyId: loyalty.id, realizationId: realization.id },
				{ removeOnComplete: { age: 60 * 60 * 24 * 30 } },
			);
		}

		return {
			id: realization.id,
			loyalty,
			childJob: childJob.repeatJobKey,
		};
	}

	/**
	 * Обрабатывает проверку оплаты реализации
	 */
	private async handleRealizationPaidCheck(data: { realizationId: number }) {
		const { realizationId } = data;
		const realization = await this.realizationService.findByFilter(realizationId);

		if (!realization) {
			throw new Error(`Realization not found id #${realizationId}`);
		}

		// Получаем связанные данные
		const [loyalty, bonusPerson] = await Promise.all([
			this.loyaltyService.getLoyaltyByFilter({ realizationId: realization.id }),
			this.loyaltyService.getBonusPesonByFilter({ realizationId: realization.id }),
		]);

		if (realization.isPaid) {
			// Активируем награды лояльности
			if (loyalty && loyalty.enabled) {
				await this.bonusQueue.add(
					'BONUS.ENABLE_REWARD',
					{ loyaltyId: loyalty.id, realizationId: realization.id },
					{ removeOnComplete: { age: 60 * 60 * 24 * 30 } },
				);
			}

			// Создаем бонусные награды
			// if (bonusPerson && bonusPerson.approved) {
			// 	await this.bonusQueue.add(
			// 		'OZON.ADD_REWARD',
			// 		{ bonusPersonId: bonusPerson.id, realizationId: realization.id },
			// 		{ removeOnComplete: { age: 60 * 60 * 24 * 30 } },
			// 	);
			// }

			return {
				isPaid: true,
				bonusPersonId: bonusPerson?.id,
				loyaltyId: loyalty?.id,
			};
		} else {
			throw new Error(`realization id ${realization.id} is not paid`);
		}
	}
}
