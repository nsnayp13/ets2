import { Type } from 'class-transformer';
import { RealizationFilterDto } from '../realization/realization-filter.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

export class ClientWithSaleFilter {
	@ApiProperty({
		description: 'Фильтр для клиентов, которые покупали товары',
		required: false,
		type: RealizationFilterDto,
	})
	@IsOptional()
	@Type(() => RealizationFilterDto)
	withSale?: RealizationFilterDto;

	@ApiProperty({
		description: 'Фильтр для клиентов, которые НЕ покупали товары',
		required: false,
		type: RealizationFilterDto,
	})
	@IsOptional()
	@Type(() => RealizationFilterDto)
	withoutSale: RealizationFilterDto;
}
