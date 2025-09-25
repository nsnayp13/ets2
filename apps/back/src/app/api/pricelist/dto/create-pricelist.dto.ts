import { Field, InputType, Float, Int } from '@nestjs/graphql';
import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

@InputType()
export class CreatePricelistDto {
	@Field(() => String)
	@IsString()
	name: string;

	@Field(() => Float)
	@IsNumber()
	@Min(0)
	coef: number;

	@Field(() => Int)
	@IsNumber()
	@Min(0)
	deliveryDays: number;

	@Field(() => Int)
	@IsNumber()
	partnerId: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	@Min(0)
	updateDays?: number;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	status?: string;
}
