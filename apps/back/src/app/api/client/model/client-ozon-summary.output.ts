import { ObjectType, Field, Float } from '@nestjs/graphql';

/**
 * Сводка по бонусной программе Ozon (bonus_person, bonus_person_reward) для клиента.
 * Связь: Client -> ClientContact -> Contact -> BonusPerson -> BonusPersonReward.
 * Поля по аналогии с ClientLoyaltySummaryOutput (включая сгорание).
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

	/** Свободный остаток: max(0, всё начислено − всё списано) */
	@Field(() => Float)
	freeRemainder: number;

	/** Сумма сгорания: начисления старше 1 года (dateCreate < now − 1 year), не больше свободного остатка */
	@Field(() => Float)
	pointsToBurn: number;

	/** Свободный остаток после сгорания */
	@Field(() => Float)
	freeRemainderAfterBurn: number;
}
