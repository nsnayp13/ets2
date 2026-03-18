import { ObjectType, Field, Float } from '@nestjs/graphql';

/**
 * Сводка по программе лояльности (loyalty) для клиента. Пять полей.
 */
@ObjectType()
export class ClientLoyaltySummaryOutput {
	/** Всё начислено (все loyalty_reward всего времени) */
	@Field(() => Float)
	allAccrued: number;

	/** Всё списано (все loyalty_product_order всего времени, price * qty) */
	@Field(() => Float)
	allSpent: number;

	/** Начислено за период */
	@Field(() => Float)
	accruedForPeriod: number;

	/** Списано за период */
	@Field(() => Float)
	spentForPeriod: number;

	/** Свободный остаток: всё начислено − всё списано */
	@Field(() => Float)
	freeRemainder: number;

	/** Сумма сгорания: начисления старше 1 года (lr.dateCreate < now - 1 year) */
	@Field(() => Float)
	pointsToBurn: number;

	/** Свободный остаток после сгорания: свободный остаток − сумма сгорания (что останется после списания сгоревших) */
	@Field(() => Float)
	freeRemainderAfterBurn: number;
}
