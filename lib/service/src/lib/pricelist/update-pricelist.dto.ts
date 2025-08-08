import { Field, InputType, Int } from '@nestjs/graphql';
import { IsNumber } from 'class-validator';
import { BasePricelistDto } from './base-pricelist.dto';

@InputType()
export class UpdatePricelistDto extends BasePricelistDto {
	@Field(() => Int)
	@IsNumber()
	id: number;
}
