import { Field, ID, Int, Float, InputType } from '@nestjs/graphql';
import { IsString, IsInt, IsNumber } from 'class-validator';

@InputType()
export class OzonBrandRateCreateInput {
	@Field(() => ID)
	@IsString()
	bonusPersonId: string;

	@Field(() => Int)
	@IsInt()
	brandId: number;

	@Field(() => Float)
	@IsNumber()
	rate: number;
}
