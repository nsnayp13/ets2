import { Field, Int, ObjectType } from '@nestjs/graphql';
import { OfferCalculated } from '../../offer-calculated/offer-calculated.model';

/**
 * Payload подписки обновления товара в корзине: полная модель оффера с basketItem.
 */
@ObjectType()
export class BasketItemUpdatedOutput {
	@Field(() => Int)
	basketId: number;

	@Field(() => Int)
	accountId: number;

	@Field(() => OfferCalculated)
	offer: OfferCalculated;
}
