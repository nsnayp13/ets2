import { Field, Int, ObjectType } from '@nestjs/graphql';

import { ProductBase } from './product-base.model';
import { OfferCalculated } from '../offer/offer-calculated.model';
import { Kit } from '../kit/kit.model';

@ObjectType()
export class ProductOffer {
	@Field(() => ProductBase, { nullable: false })
	product: ProductBase;

	@Field(() => [OfferCalculated], { nullable: false })
	offers: OfferCalculated[];

	@Field(() => [Kit], { nullable: false })
	kits: Kit[];
}
