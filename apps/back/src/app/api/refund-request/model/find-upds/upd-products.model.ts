import { ObjectType, Field } from '@nestjs/graphql';
import { UpdProductItemType } from './upd-product-item.model';

@ObjectType()
export class UpdProductsType {
	@Field(() => [UpdProductItemType])
	list: UpdProductItemType[];
}
