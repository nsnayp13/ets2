import { Field, Float, ObjectType } from '@nestjs/graphql';

/**
 * Контекст бонусной программы для текущего аккаунта.
 * Используется в личном кабинете для отображения доступных баллов.
 */
@ObjectType('LoyaltyAccountCtx')
export class LoyaltyAccountCtxOutput {
	/** Подключена ли бонусная программа для аккаунта (loyalty или ozon) */
	@Field(() => Boolean)
	hasLoyalty!: boolean;

	/** Доступное количество баллов (loyaltyScope + ozonScope) */
	@Field(() => Float)
	availablePoints!: number;
}
