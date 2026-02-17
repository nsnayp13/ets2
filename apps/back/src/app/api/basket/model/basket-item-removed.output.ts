import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

/**
 * Payload подписки удаления товара из корзины: только basketItemId, basketId, offerId.
 */
@ObjectType()
export class BasketItemRemovedOutput {
	@Field(() => Int)
	accountId: number;

	@Field(() => BigIntScalar, { description: 'ID элемента корзины (basketItem)' })
	basketItemId: number;

	@Field(() => Int)
	basketId: number;

	@Field(() => BigIntScalar)
	offerId: number;
}
