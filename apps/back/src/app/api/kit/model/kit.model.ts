import { Field, Int, ObjectType } from '@nestjs/graphql';
import { ProductStockModel } from '../../product-calculated/models/product-stock.model';

@ObjectType()
export class KitWithQnt extends ProductStockModel {
	@Field(() => Int)
	qty: number;
}

@ObjectType()
export class Kit extends ProductStockModel {
	@Field(() => [KitWithQnt], { nullable: true })
	items?: KitWithQnt[];
}
