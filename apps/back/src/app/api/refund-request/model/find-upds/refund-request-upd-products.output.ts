import { ObjectType, Field } from '@nestjs/graphql';
import { RefundRequestUpdProductItemOutput } from './refund-request-upd-product-item.output';

@ObjectType()
export class RefundRequestUpdProductsOutput {
	@Field(() => [RefundRequestUpdProductItemOutput])
	list: RefundRequestUpdProductItemOutput[];
}
