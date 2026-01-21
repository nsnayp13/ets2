import { ObjectType, Field, ID, Int, Float } from '@nestjs/graphql';

@ObjectType()
export class LoyaltyBrandRateOutput {
	@Field(() => ID)
	id: string;

	@Field(() => Int)
	loyaltyId: number;

	@Field(() => Int)
	brandId: number;

	@Field(() => Float)
	rate: number;
}
