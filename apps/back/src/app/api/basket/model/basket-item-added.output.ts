import { Field, Int, ObjectType } from '@nestjs/graphql';
import { ItemModel } from './item.model';

/**
 * Payload для subscription добавления товара в корзину
 */
@ObjectType()
export class BasketItemAddedOutput extends ItemModel {
	@Field(() => Int)
	basketId: number;

	@Field(() => Int)
	accountId: number;

	@Field(() => Int)
	offerId: number;
}
