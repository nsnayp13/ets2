import { Field, Int, Float, InputType } from '@nestjs/graphql';
import { IsInt, IsNumber } from 'class-validator';

@InputType()
export class LoyaltyBrandRateCreateNestedInput {
	@Field(() => Int)
	@IsInt()
	brandId!: number;

	@Field(() => Float)
	@IsNumber()
	rate!: number;
}
