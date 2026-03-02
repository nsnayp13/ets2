import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BasketModel } from './basket.model';

/**
 * Payload подписки добавления корзины: полная модель корзины.
 */
@ObjectType()
export class BasketAddedOutput {
	@Field(() => Int)
	accountId: number;

	@Field(() => BasketModel)
	basket: BasketModel;
}
