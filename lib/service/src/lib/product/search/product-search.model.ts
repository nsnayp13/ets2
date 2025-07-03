import { Field, ObjectType } from '@nestjs/graphql';
import { ProductStockModel } from '../stock/product-stock.model';

@ObjectType()
export class ProductSearch extends ProductStockModel {
	@Field(() => Number)
	hitId: number;

	@Field({ nullable: true })
	hitKey?: string;

	@Field({ nullable: true })
	total?: number;

	@Field({ nullable: true })
	department?: number;
}
