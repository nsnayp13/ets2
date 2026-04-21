import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import type { RefundRequestId } from './refund-request-id.type';
import { RefundRequestIdScalar } from '../refund-request-id.scalar';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@ObjectType()
export class RefundRequestProductOutput {
	@Field(() => Int)
	id: number;

	@Field(() => RefundRequestIdScalar)
	refundRequestId: RefundRequestId;

	@Field(() => BigIntScalar, { nullable: true })
	productId?: number | null;

	@Field(() => Float)
	qty: number;

	@Field(() => String)
	nameFromDocument: string;

	@Field(() => Float)
	priceFromDocument: number;

	@Field(() => String, { nullable: true })
	gtd?: string | null;
}
