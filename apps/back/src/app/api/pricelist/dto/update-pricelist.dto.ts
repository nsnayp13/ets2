import { Field, InputType, Float, Int } from '@nestjs/graphql';
import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

@InputType()
export class UpdatePricelistDto {
	@Field(() => Int)
	@IsNumber()
	id: number;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsString()
	name?: string;

	@Field(() => Float, { nullable: true })
	@IsOptional()
	@IsNumber()
	@Min(0)
	coef?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	@Min(0)
	deliveryDays?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	partnerId?: number;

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
