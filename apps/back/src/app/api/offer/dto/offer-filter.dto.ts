import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNumber, IsOptional } from 'class-validator';
import { OfferFilterInterface } from '@ets/service';

export class OfferFilterDto implements OfferFilterInterface {
	@ApiProperty({ example: [1], type: 'number', description: 'Массив offerId', required: false })
	@IsOptional()
	@IsArray()
	ids?: number[];

	@ApiProperty({
		example: [1778],
		type: 'number',
		description: 'Массив productId',
		required: false,
	})
	@IsOptional()
	@IsArray()
	productIds?: number[];

	@ApiProperty({
		example: -1568002,
		type: 'number',
		description: 'crossGroupId old',
		required: false,
	})
	@IsOptional()
	@IsNumber()
	crossGroupIdOld?: number;

	@ApiProperty({
		example: true,
		type: 'boolean',
		description: 'Если параметр указан, то игнорирует priceListActive',
		required: false,
	})
	@IsOptional()
	@IsBoolean()
	inSale?: boolean;
}
