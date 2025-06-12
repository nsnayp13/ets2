import { Field, ObjectType } from '@nestjs/graphql';
import { OfferCalculatedType } from './offer-calculated.type';
import { ItemModel } from '../order/item.model';

@ObjectType()
export class OfferCalculated implements OfferCalculatedType {
	@Field(() => Number)
	id: number;

	@Field(() => String)
	brand: string;

	@Field(() => String)
	crossGroupId: number;

	@Field(() => Boolean)
	inSale: boolean;

	@Field(() => String)
	name: string;

	@Field(() => Number)
	price: number;

	@Field(() => Number)
	priceCalculated: number;

	@Field(() => Number)
	priceListId: number;

	@Field(() => Number)
	productId: number;

	@Field(() => Number)
	rest: number;

	@Field(() => Number)
	srok: number;

	@Field(() => Number, { nullable: true })
	loyaltyScope?: number;

	@Field(() => ItemModel, { nullable: true })
	basketItem?: ItemModel;
}
