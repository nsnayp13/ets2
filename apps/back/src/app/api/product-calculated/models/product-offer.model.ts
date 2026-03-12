import { Field, ObjectType } from '@nestjs/graphql';
import { ProductBase } from './product-base.model';
import { Kit } from '../../kit/model/kit.model';
import { Alternative } from '../../alternative/model/alternative.model';
import { ComplexReplace } from '../../complex/model/complex-replace.model';
import { ProductStockModel } from './product-stock.model';
import { OfferCalculated } from '../../offer-calculated/offer-calculated.model';
import { ProductParam } from './product-param.model';

@ObjectType()
export class ProductImage {
	@Field(() => Number)
	id: number;

	@Field(() => String)
	path: string;

	@Field(() => Number, { nullable: true })
	productId?: number;

	@Field(() => String, { nullable: true })
	brand?: string;

	@Field(() => String, { nullable: true })
	oem?: string;
}

@ObjectType()
export class ProductOffer {
	@Field(() => ProductBase, { nullable: false })
	product: ProductBase;

	@Field(() => [OfferCalculated], { nullable: false })
	offers: OfferCalculated[];

	@Field(() => [Kit], { nullable: true })
	kits?: Kit[];

	@Field(() => [Alternative], { nullable: true })
	alternatives?: Alternative[];

	@Field(() => [ComplexReplace], { nullable: true })
	complexReplaces?: ComplexReplace[];

	@Field(() => [ProductStockModel], { nullable: true })
	associated?: ProductStockModel[];

	@Field(() => [ProductImage], { nullable: false })
	images: ProductImage[];

	@Field(() => [ProductParam], { nullable: true })
	params?: ProductParam[];

	/** Признак наличия товара (product) в каталогах (catalog) */
	@Field(() => Boolean, { nullable: true })
	inCatalogs?: boolean;
}
