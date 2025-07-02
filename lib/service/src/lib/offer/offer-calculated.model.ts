import { Field, ObjectType } from '@nestjs/graphql';
import { OfferCalculatedType } from './offer-calculated.type';
import { ItemModel } from '../order/item.model';

@ObjectType()
export class OfferCalculatedDelivery {
	@Field(() => Number)
	srok: number;
	@Field(() => Number)
	aviaSrok: number;
	@Field(() => Number)
	aviaPrice: number;
}

@ObjectType()
export class OfferCalculatedPricelist {
	@Field(() => Number)
	id: number;
	@Field(() => Boolean)
	isEts: boolean;
	@Field(() => Number)
	probability: number;
	@Field(() => String)
	name: string;
	@Field(() => String)
	shortName: string;
}

@ObjectType()
export class OfferCalculatedRivalPrice {
	@Field(() => String)
	name: string;
	@Field(() => Number)
	price: number;
}

@ObjectType()
export class OfferCalculatedPrices {
	@Field(() => Number)
	price: number;
	@Field(() => Number, { nullable: true })
	specialPrice: number | null;
	@Field(() => [OfferCalculatedRivalPrice])
	rivalPrices: OfferCalculatedRivalPrice[];
}

@ObjectType()
export class OfferCalculated implements OfferCalculatedType {
	@Field(() => Number)
	id: number;

	@Field(() => String)
	brand: string;

	@Field(() => Number)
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

	@Field(() => OfferCalculatedDelivery)
	delivery: OfferCalculatedDelivery;

	@Field(() => OfferCalculatedPricelist)
	pricelist: OfferCalculatedPricelist;

	@Field(() => OfferCalculatedPrices)
	prices: OfferCalculatedPrices;

	@Field(() => Number, { nullable: true })
	multyQty?: number;

	@Field(() => String, { nullable: true })
	weight?: string;

	@Field(() => Number, { nullable: true })
	loyaltyBalls?: number;
}
