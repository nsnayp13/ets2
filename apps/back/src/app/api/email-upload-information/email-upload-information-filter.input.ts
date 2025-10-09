import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional } from 'class-validator';

@InputType()
export class EmailUploadInformationFilterInput {
	@Field(() => Int, { nullable: true, description: 'Filter by price list ID' })
	@IsOptional()
	@IsNumber()
	priceListId?: number;
}
