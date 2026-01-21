import { Field, ID, Float, InputType } from '@nestjs/graphql';
import { IsString, IsOptional, IsNumber } from 'class-validator';

@InputType()
export class OzonBrandRateUpdateInput {
	@Field(() => ID)
	@IsString()
	id: string;

	@Field(() => Float, { nullable: true })
	@IsOptional()
	@IsNumber()
	rate?: number;
}
