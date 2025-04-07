import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { RealizationFilterDto } from './realization-filter.dto';

export class RealizationSummaryFilterDto extends RealizationFilterDto {
	@ApiProperty({
		description: 'Группировка по полю',
		required: false,
		type: String,
		example: 'authorId',
	})
	@IsOptional()
	@IsString()
	groupBy: string;
}
