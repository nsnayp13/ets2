import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { RealizationFilterDto } from '../../orders/dto/realization-filter.dto';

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
