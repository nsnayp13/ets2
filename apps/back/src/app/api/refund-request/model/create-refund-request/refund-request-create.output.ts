import { ObjectType, Field, Int } from '@nestjs/graphql';
import type { RefundRequestId } from '../refund-request-id.type';
import { RefundRequestIdScalar } from '../../refund-request-id.scalar';

@ObjectType()
export class RefundRequestCreateOutput {
	@Field(() => RefundRequestIdScalar)
	id: RefundRequestId;

	@Field(() => String, { nullable: true })
	uuid?: string | null;

	@Field(() => String)
	documentNumber: string;

	@Field(() => Int)
	statusId: number;

	@Field(() => Boolean)
	isDraft: boolean;
}
