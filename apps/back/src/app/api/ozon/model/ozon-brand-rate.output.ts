import { ObjectType, Field, ID, Int, Float } from '@nestjs/graphql';

@ObjectType()
export class OzonBrandRateOutput {
	@Field(() => ID)
	id: string;

	@Field(() => Int)
	bonusPersonId: number;

	@Field(() => Int)
	brandId: number;

	@Field(() => Float)
	rate: number;
}
