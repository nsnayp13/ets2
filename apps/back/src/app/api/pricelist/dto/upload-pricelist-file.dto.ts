import { IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UploadPricelistFileDto {
	@ApiProperty({ description: 'Price list ID' })
	@IsNumber()
	priceListId: number;
}
