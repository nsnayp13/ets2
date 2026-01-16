import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@ObjectType()
export class OfferRequestItemOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	offerRequestId: number;

	@Field(() => BigIntScalar)
	productId: number;

	@Field(() => BigIntScalar)
	hitId: number;

	@Field(() => Int)
	quantity: number;

	@Field(() => Int)
	order: number;

	@Field(() => Date)
	dateCreate: Date;

	// ResolveField - загружается через DataLoader в resolver
	// product?: ProductOutput;
}
