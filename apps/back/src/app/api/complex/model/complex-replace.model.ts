import { Field, Int, ObjectType } from '@nestjs/graphql';
import { ProductStockModel } from '../../product-calculated/models/product-stock.model';

@ObjectType()
export class ComplexProduct extends ProductStockModel {
	@Field(() => Int)
	qty: number;

	@Field(() => Boolean)
	searchEnabled: boolean;

	@Field(() => Boolean)
	isSource: boolean;
}

@ObjectType()
export class ComplexReplaceProducts {
	@Field(() => [ComplexProduct], { nullable: false })
	productsFrom?: ComplexProduct[];

	@Field(() => [ComplexProduct], { nullable: false })
	productsTo?: ComplexProduct[];
}

@ObjectType()
export class ComplexReplaceImage {
	@Field(() => String)
	link: string;

	@Field(() => String)
	description: string;
}

@ObjectType()
export class ComplexReplace {
	@Field(() => Int)
	id: number;

	@Field(() => String)
	name: string;

	@Field(() => String)
	description: string;

	@Field(() => Number)
	userId: number;

	@Field(() => ComplexReplaceProducts, { nullable: false })
	products: ComplexReplaceProducts;

	@Field(() => [ComplexReplaceImage], { nullable: false })
	images: ComplexReplaceImage[];
}
