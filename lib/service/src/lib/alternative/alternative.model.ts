import { Field, Int, ObjectType } from '@nestjs/graphql';
import { ProductStockModel } from '../product/stock/product-stock.model';

@ObjectType()
export class Alternative extends ProductStockModel {
	@Field(() => Int)
	qty: number;
}
