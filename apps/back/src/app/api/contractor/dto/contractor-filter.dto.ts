import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { ContractorFilterInterface } from '@ets/service';
import { RealizationFilterDto } from '../../orders/dto/realization-filter.dto';
import { Type } from 'class-transformer';

export class ContractorFilterDto implements ContractorFilterInterface {
	@ApiProperty({
		example: 1,
		type: 'number',
		description: 'ID',
		required: false,
	})
	@IsOptional()
	id?: number;

	@ApiProperty({
		example: '516891881911',
		type: 'string',
		description: 'ИНН',
		required: false,
	})
	@IsOptional()
	inn?: string;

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
