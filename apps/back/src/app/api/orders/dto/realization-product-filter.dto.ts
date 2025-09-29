import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional } from 'class-validator';
import { RealizationProductFilterInterface } from '@ets/service';
import { ProductFilterDto } from './product-filter.dto';

export class RealizationProductFilterDto
	extends ProductFilterDto
	implements RealizationProductFilterInterface
{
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
