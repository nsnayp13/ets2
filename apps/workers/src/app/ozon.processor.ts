import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import {
	BonusCalculationService,
	BonusPersonRewardEntity,
	BonusPersonDepartmentEntity,
	Period,
	PeriodService,
	RealizationEntity,
	RealizationService,
} from '@ets/service';

@Processor(BULL_QUEUES.OZON)
export class OzonProcessor extends WorkerHost {
	private logger = new Logger(OzonProcessor.name);

	constructor(
		private em: EntityManager,
		private realizationService: RealizationService,
		private bonusCalculationService: BonusCalculationService,
		private periodService: PeriodService,
	) {
		super();
	}

	@CreateRequestContext()
	async process(_job: Job): Promise<any> {
		return await this.handleOzonRewards(this.periodService.toDate(Period.TODAY));
	}

	private async handleOzonRewards(
		period: [Date, Date],
	): Promise<Array<{ realizationId: number; reward: number | string }>> {
		// Получаем все оплаченные реализации за период с партнерами
		const realizations = await this.em.getRepository(RealizationEntity).find(
			{
				isPaid: true,
				datePayment: {
					$gte: period[0],
					$lte: period[1],
				},
				partner: { $ne: null },
			},
			{ populate: ['contractor', 'partner'] },
		);

		const results: Array<{ realizationId: number; reward: number | string }> = [];

		for await (const realization of realizations) {
			try {
				// Проверяем, есть ли уже награда за эту реализацию (глобально)
				const existingReward = await this.em.findOne(BonusPersonRewardEntity, {
					description: `Реализация id ${realization.id}`,
				});

				if (existingReward) continue;

				if (!realization.contractor) continue;

				// Ищем бонусное лицо, которое привязано к отделу партнера
				const bonusPersonDepartment = await this.em.findOne(
					BonusPersonDepartmentEntity,
					{
						department: realization.partner,
						bonusPerson: {
							approved: true,
							contactPerson: {
								clientContact: {
									client: {
										clientContractors: {
											contractor: realization.contractor,
										},
									},
								},
							},
						},
					},
					{
						populate: ['bonusPerson', 'bonusPerson.contactPerson'],
					},
				);

				if (!bonusPersonDepartment) continue;

				const bonusPerson = bonusPersonDepartment.bonusPerson;

				// Проверяем, что дата создания бонусного лица раньше даты реализации
				if (bonusPerson.dateCreate >= realization.period) continue;

				const reward = await this.bonusCalculationService.createBonusPersonReward(
					bonusPerson,
					realization,
				);

				if (reward) {
					await this.em.persistAndFlush(reward);
					results.push({
						realizationId: realization.id,
						reward: reward.id,
					});
				}
			} catch (error) {
				results.push({
					realizationId: realization.id,
					reward: error instanceof Error ? error.message : 'Unknown error',
				});
			}
		}

		await this.em.flush();

		return results;
	}
}
