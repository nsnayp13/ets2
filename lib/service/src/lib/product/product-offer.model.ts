import { Field, ObjectType } from '@nestjs/graphql';

import { ProductBase } from './product-base.model';
import { OfferCalculated } from '../offer/offer-calculated.model';
import { Kit } from '../kit/kit.model';
import { Alternative } from '../alternative/alternative.model';
import { ComplexReplace } from '../complex/complex-replace.model';
import { ProductStockModel } from './stock/product-stock.model';

@ObjectType()
export class ProductImage {
	@Field(() => Number)
	id: number;

	@Field(() => String)
	path: string;

	@Field(() => Number, { nullable: true })
	productId?: number;
}

@ObjectType()
export class ProductOffer {
	@Field(() => ProductBase, { nullable: false })
	product: ProductBase;

	@Field(() => [OfferCalculated], { nullable: false })
	offers: OfferCalculated[];

	@Field(() => [Kit], { nullable: false })
	kits: Kit[];

	@Field(() => [Alternative], { nullable: false })
	alternatives: Alternative[];

	@Field(() => [ComplexReplace], { nullable: false })
	complexReplaces: ComplexReplace[];

	@Field(() => [ProductStockModel], { nullable: false })
	associated: ProductStockModel[];

	@Field(() => [ProductImage], { nullable: false })
	images: ProductImage[];
}
