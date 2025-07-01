import { Field, ObjectType } from '@nestjs/graphql';
import { ProductBase } from './product-base.model';
import { StockType } from './product-search.model';

@ObjectType()
export class ProductStockModel extends ProductBase {
	@Field(() => StockType, { nullable: true })
	stockType?: StockType;
}
