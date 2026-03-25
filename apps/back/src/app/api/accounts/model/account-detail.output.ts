import { Field, ObjectType } from '@nestjs/graphql';
import { AccountBase } from './account-base.output';

@ObjectType()
export class AccountDetail extends AccountBase {
	@Field(() => Boolean)
	active: boolean;

	@Field(() => Boolean)
	complexEnabled: boolean;

	@Field(() => Number)
	minOrderSum: number;

	@Field(() => Boolean)
	apiEnabled: boolean;

	@Field(() => String)
	clientName: string;

	/**
	 * Включена ли программа лояльности ETS (начисление % баллов с покупок, LoyaltyEntity).
	 * Ozon в этот флаг не входит.
	 */
	@Field(() => Boolean)
	loyaltyEnabled: boolean;
}
