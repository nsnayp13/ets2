import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import {
	RealizationService,
	LoyaltyService,
	BonusPersonEntity,
	BonusCalculationService,
	BonusCalculationError,
} from '@ets/service';

@Processor(BULL_QUEUES.LOYALTY_AND_OZON)
export class BonusProcessor extends WorkerHost {
	private logger = new Logger(BonusProcessor.name);

	constructor(
		private em: EntityManager,
		private loyaltyService: LoyaltyService,
		private realizationService: RealizationService,
		private bonusCalculationService: BonusCalculationService,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		try {
			switch (job.name) {
				case 'BONUS.ADD_REWARD':
					return await this.handleAddLoyaltyReward(job.data);
				case 'BONUS.ENABLE_REWARD':
					return await this.handleEnableLoyaltyReward(job.data);
				case 'OZON.ADD_REWARD':
					return await this.handleAddBonusPersonReward(job.data);
				default:
					throw new BonusCalculationError({
						message: `Не реализован метод: ${job.name}`,
					});
			}
		} catch (error) {
			this.logger.error(`Error processing job ${job.name}:`, error);
			throw error;
		}
	}

	private async handleAddLoyaltyReward(data: { realizationId: number; loyaltyId: number }) {
		const { realizationId, loyaltyId } = data;

		const realization = await this.realizationService.findByFilter(realizationId);
		if (!realization) {
			throw new BonusCalculationError({
				message: `Realization not found id #${realizationId}`,
			});
		}

		const loyalty = await this.loyaltyService.getLoyaltyByFilter({ id: loyaltyId });
		if (!loyalty) {
			throw new BonusCalculationError({ message: `Loyalty not found id #${loyaltyId}` });
		}

		const reward = await this.bonusCalculationService.createLoyaltyReward(loyalty, realization);
		await this.em.persistAndFlush(reward);

		return { rewardId: reward.id, value: reward.value };
	}

	private async handleEnableLoyaltyReward(data: { realizationId: number }) {
		const { realizationId } = data;

		const realization = await this.realizationService.findByFilter(realizationId);
		if (!realization) {
			throw new BonusCalculationError({
				message: `Realization not found id #${realizationId}`,
			});
		}

		const reward = await this.bonusCalculationService.enableLoyaltyReward(realization);
		await this.em.persistAndFlush(reward);

		return { rewardId: reward.id };
	}

	private async handleAddBonusPersonReward(data: {
		bonusPersonId: number;
		realizationId: number;
	}) {
		const { bonusPersonId, realizationId } = data;

		const realization = await this.realizationService.findByFilter(realizationId);
		if (!realization) {
			throw new BonusCalculationError({
				message: `Realization not found id #${realizationId}`,
			});
		}

		const bonusPerson = await this.em.findOne(BonusPersonEntity, {
			id: bonusPersonId.toString(),
		});
		if (!bonusPerson) {
			throw new BonusCalculationError({
				message: `BonusPerson not found id #${bonusPersonId}`,
			});
		}

		const reward = await this.bonusCalculationService.createBonusPersonReward(
			bonusPerson,
			realization,
		);

		if (reward) {
			await this.em.persistAndFlush(reward);
			return { rewardId: reward.id, value: reward.value };
		}

		return { message: 'No reward created' };
	}
}
