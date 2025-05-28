import { Field, Int, ObjectType } from '@nestjs/graphql';
import { ProductBase } from '../product/product-base.model';

@ObjectType()
export class KitWithQnt extends ProductBase {
	@Field(() => Int)
	qty: number;
}

@ObjectType()
export class Kit extends ProductBase {
	@Field(() => [KitWithQnt], { nullable: true })
	items?: KitWithQnt[];
}
