import { IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UploadPricelistFileDto {
	@ApiProperty({ description: 'Price list ID' })
	@Type(() => Number)
	@IsNumber()
	priceListId: number;
}
