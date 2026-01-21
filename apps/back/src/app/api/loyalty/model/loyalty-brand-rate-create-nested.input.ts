import { Field, Int, Float, InputType, ID } from '@nestjs/graphql';
import { IsInt, IsNumber, IsOptional, IsString } from 'class-validator';

@InputType()
export class LoyaltyBrandRateCreateNestedInput {
	@Field(() => ID, { nullable: true })
	@IsOptional()
	@IsString()
	id?: string;

	@Field(() => Int)
	@IsInt()
	brandId!: number;

	@Field(() => Float)
	@IsNumber()
	rate!: number;
}
