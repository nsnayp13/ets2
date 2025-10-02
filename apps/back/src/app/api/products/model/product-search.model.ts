import { Field, ObjectType } from '@nestjs/graphql';
import { ProductStockModel } from './product-stock.model';
import { ProductParam } from './product-param.model';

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

	@Field(() => [ProductParam], { nullable: true })
	params?: ProductParam[];
}
