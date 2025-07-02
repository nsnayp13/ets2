import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional } from 'class-validator';
import { ProductFilterDto } from '../product/product-filter.dto';

export class RealizationProductFilterDto extends ProductFilterDto {
	@ApiProperty({
		example: [1],
		type: 'number',
		description: 'ID подразделений',
		required: false,
	})
	@IsOptional()
	@IsArray()
	departmentIds?: number[];

	@ApiProperty({
		example: [1],
		type: 'number',
		description: 'ID авторов документов',
		required: false,
	})
	@IsOptional()
	@IsArray()
	authorIds?: number[];
}
