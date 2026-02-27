import { Field, Int, ObjectType } from '@nestjs/graphql';

/**
 * Payload подписки удаления корзины: basketId и accountId.
 */
@ObjectType()
export class BasketRemovedOutput {
	@Field(() => Int)
	accountId: number;

	@Field(() => Int)
	basketId: number;
}
