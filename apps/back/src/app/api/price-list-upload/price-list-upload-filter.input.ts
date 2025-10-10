import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional } from 'class-validator';

@InputType()
export class PriceListUploadFilterInput {
	@Field(() => Int, { nullable: true, description: 'Filter by price list ID' })
	@IsOptional()
	@IsNumber()
	priceListId?: number;
}
