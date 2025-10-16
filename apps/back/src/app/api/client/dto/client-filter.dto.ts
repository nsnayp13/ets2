import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { ClientFilterWithSaleInterface } from '@ets/service';
import { RealizationFilterDto } from '../../orders/dto/realization-filter.dto';

export class ClientFilterDto implements ClientFilterWithSaleInterface {
	@ApiProperty({
		example: 1,
		type: 'number',
		description: 'ID',
		required: false,
	})
	@IsOptional()
	id?: number;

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
	withoutSale?: RealizationFilterDto;
}
