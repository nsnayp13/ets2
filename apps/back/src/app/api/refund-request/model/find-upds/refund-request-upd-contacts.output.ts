import { ObjectType, Field } from '@nestjs/graphql';
import { RefundRequestUpdContactOutput } from './refund-request-upd-contact.output';

@ObjectType()
export class RefundRequestUpdContactsOutput {
	@Field(() => [RefundRequestUpdContactOutput])
	list: RefundRequestUpdContactOutput[];
}
