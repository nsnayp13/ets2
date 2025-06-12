import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString } from 'class-validator';
import { RealizationProductFilterDto } from '../realization-product/realization-product-filter.dto';

export class RealizationFilterDto extends RealizationProductFilterDto {
	@ApiProperty({
		description: 'Период фильтрации',
		required: false,
		type: [Date],
		example: ['2025-02-01', '2025-02-28'],
	})
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	period?: [Date, Date];
}
