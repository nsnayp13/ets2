import { InputType, Field, Int } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { PriceListUploadStatus } from '@ets/service';

@InputType()
export class PriceListUploadFilterInput {
	@Field(() => Int, { nullable: true, description: 'Filter by price list ID' })
	@IsOptional()
	@IsNumber()
	priceListId?: number;

	@Field(() => PriceListUploadStatus, { nullable: true })
	@IsOptional()
	@IsString()
	status?: PriceListUploadStatus;
}
