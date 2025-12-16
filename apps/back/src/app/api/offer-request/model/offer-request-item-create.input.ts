import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsPositive, Min } from 'class-validator';
import { CreateOfferRequestItemType } from '@ets/service';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@InputType()
export class CreateOfferRequestItemInput implements CreateOfferRequestItemType {
	@Field(() => Int)
	@IsInt()
	offerRequestId: number;

	@Field(() => BigIntScalar)
	@IsInt()
	productId: number;

	@Field(() => BigIntScalar)
	@IsInt()
	hitId: number;

	@Field(() => Int)
	@IsInt()
	@IsPositive()
	@Min(1)
	quantity: number;

	@Field(() => Int, { nullable: true })
	@IsInt()
	order?: number;
}
