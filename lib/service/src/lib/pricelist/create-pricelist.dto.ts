import { Field, InputType, Float, Int } from '@nestjs/graphql';
import { IsString, IsNumber, Min } from 'class-validator';
import { BasePricelistDto } from './base-pricelist.dto';

@InputType()
export class CreatePricelistDto extends BasePricelistDto {
	@Field(() => String)
	@IsString()
	name!: string;

	@Field(() => Float)
	@IsNumber()
	@Min(0)
	coef!: number;

	@Field(() => Int)
	@IsNumber()
	@Min(0)
	deliveryDays!: number;

	@Field(() => Int)
	@IsNumber()
	partnerId!: number;
}
