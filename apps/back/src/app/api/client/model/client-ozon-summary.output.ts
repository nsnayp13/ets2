import { ObjectType, Field, Float } from '@nestjs/graphql';

/**
 * Сводка по бонусной программе Ozon (bonus_person, bonus_person_reward) для клиента.
 * Связь: Client -> ClientContact -> Contact -> BonusPerson -> BonusPersonReward.
 * Пять полей по аналогии с ClientLoyaltySummaryOutput.
 */
@ObjectType()
export class ClientOzonSummaryOutput {
	/** Всё начислено (SUM bonus_person_reward.value где value > 0) */
	@Field(() => Float)
	allAccrued: number;

	/** Всё списано (SUM |value| где value < 0) */
	@Field(() => Float)
	allSpent: number;

	/** Начислено за период */
	@Field(() => Float)
	accruedForPeriod: number;

	/** Списано за период */
	@Field(() => Float)
	spentForPeriod: number;

	/** Свободный остаток: всё начислено − всё списано (может быть отрицательным при перерасходе) */
	@Field(() => Float)
	freeRemainder: number;
}
