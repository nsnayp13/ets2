import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional } from 'class-validator';

export class ProductFilterDto {
	@ApiProperty({
		example: [1],
		type: 'number',
		description: 'ID товаров',
		required: false,
	})
	@IsOptional()
	@IsArray()
	productIds?: number[];

	@ApiProperty({
		example: [1],
		type: 'number',
		description: 'ID брендов',
		required: false,
	})
	@IsOptional()
	@IsArray()
	brandIds?: number[];

	@ApiProperty({
		example: [1],
		type: 'number',
		description: 'ID групп товаров',
		required: false,
	})
	@IsOptional()
	@IsArray()
	groupIds?: number[];
}
