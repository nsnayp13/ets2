import { Field, ObjectType } from '@nestjs/graphql';
import { OfferCalculatedType } from './offer-calculated.type';
import { ItemModel } from '../order/item.model';

@ObjectType()
export class OfferCalculatedDelivery {
	@Field(() => Number)
	srok: number;
	@Field(() => Number, { nullable: true })
	aviaSrok: number | null;
	@Field(() => Number, { nullable: true })
	aviaPrice: number | null;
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
	@Field(() => Number)
	priceOrigin: number;
}

@ObjectType()
export class OfferCalculated implements OfferCalculatedType {
	@Field(() => Number)
	id: number;

	@Field(() => Number)
	productId: number;

	@Field(() => String)
	name: string;

	@Field(() => String)
	brand: string;

	@Field(() => Number)
	crossGroupId: number;

	@Field(() => Number)
	rest: number;

	@Field(() => Boolean)
	inSale: boolean;

	@Field(() => ItemModel, { nullable: true })
	basketItem?: ItemModel;

	@Field(() => Number, { nullable: true })
	loyaltyScope?: number;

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

	@Field(() => String, { nullable: true })
	oem?: string;
}
