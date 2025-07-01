import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional } from 'class-validator';
import { RealizationFilterDto } from './realization-filter.dto';
import { GroupBy } from './realization-filter.output';

export class RealizationSummaryFilterDto extends RealizationFilterDto {
	@ApiProperty({
		example: ['day', 'departmentId'],
		type: 'string',
		description: 'Поля для группировки',
		required: false,
	})
	@IsOptional()
	@IsArray()
	groupBy?: GroupBy[];
}
