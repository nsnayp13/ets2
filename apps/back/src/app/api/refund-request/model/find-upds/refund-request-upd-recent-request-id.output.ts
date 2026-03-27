import { ObjectType, Field, Int } from '@nestjs/graphql';
import type { RefundRequestId } from '../refund-request-id.type';
import { RefundRequestIdScalar } from '../../refund-request-id.scalar';

@ObjectType()
export class RefundRequestUpdRecentRequestIdOutput {
	@Field(() => RefundRequestIdScalar)
	id: RefundRequestId;

	@Field(() => String)
	uid: string;

	@Field(() => String)
	date: string;
}
