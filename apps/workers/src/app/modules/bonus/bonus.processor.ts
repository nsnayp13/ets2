import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager, raw } from '@mikro-orm/postgresql';
import {
	BonusCalculationService,
	LoyaltyEntity,
	LoyaltyRewardEntity,
	LoyaltyService,
	Period,
	PeriodService,
	RealizationEntity,
	RealizationService,
} from '@ets/service';

@Processor(BULL_QUEUES.LOYALTY)
export class BonusProcessor extends WorkerHost {
	private logger = new Logger(BonusProcessor.name);

	constructor(
		private em: EntityManager,
		private loyaltyService: LoyaltyService,
		private realizationService: RealizationService,
		private bonusCalculationService: BonusCalculationService,
		private periodService: PeriodService,
	) {
		super();
	}

	@CreateRequestContext()
	async process(_job: Job): Promise<any> {
		return await this.handleLoyaltyRewards(this.periodService.toDate(Period.TODAY));
	}

	private async handleLoyaltyRewards(
		period: [Date, Date],
	): Promise<Array<{ realizationId: number; reward: number | string }>> {
		const realizationsToReward: { realization_id: number; loyalty_id: number }[] =
			await this.realizationService
				.createQb()
				.where({
					loyaltyReward: null,
					contractor: {
						clientContractors: { client: { company: { loyalty: { enabled: true } } } },
					},
					period: {
						$gte: period[0],
						$lte: period[1],
					},
				})
				.groupBy([raw('r0.id'), raw('l6.id')])
				.select([raw('r0.id as realization_id'), raw('l6.id as loyalty_id')])
				.execute();

		const results: Array<{ realizationId: number; reward: number | string }> = [];

		console.log(realizationsToReward);

		for await (const row of realizationsToReward) {
			try {
				const reward = await this.loyaltyRewardCalculate(row);
				await this.em.persistAndFlush(reward);
				results.push({
					realizationId: row.realization_id,
					reward: reward.id,
				});
			} catch (error) {
				results.push({
					realizationId: row.realization_id,
					reward: error instanceof Error ? error.message : 'Unknown error',
				});
			}
		}

		const rewardsToEnable = await this.em.getRepository(LoyaltyRewardEntity).find({
			available: false,
			realization: {
				isPaid: true,
				datePayment: {
					$gte: period[0],
					$lte: period[1],
				},
			},
		});

		for await (const loyaltyReward of rewardsToEnable) {
			loyaltyReward.available = true;
			await this.em.persist(loyaltyReward);
		}

		await this.em.flush();

		return results;
	}

	private async loyaltyRewardCalculate(data: { realization_id: number; loyalty_id: number }) {
		const { realization_id, loyalty_id } = data;

		const realization = await this.em.getRepository(RealizationEntity).findOne(realization_id);
		const loyalty = await this.em.getRepository(LoyaltyEntity).findOne(loyalty_id);
		const reward = await this.bonusCalculationService.createLoyaltyReward(loyalty, realization);
		return reward;
	}
}
