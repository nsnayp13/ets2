import { Field, Int, ObjectType } from '@nestjs/graphql';
import { OfferCalculated } from '../../offer-calculated/offer-calculated.model';

/**
 * Payload подписки добавления товара в корзину: полная модель оффера с basketItem.
 */
@ObjectType()
export class BasketItemAddedOutput {
	@Field(() => Int)
	basketId: number;

	@Field(() => Int)
	accountId: number;

	@Field(() => OfferCalculated)
	offer: OfferCalculated;
}
