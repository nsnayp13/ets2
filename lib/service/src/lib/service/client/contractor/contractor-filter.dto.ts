import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { ClientWithSaleFilter } from '../with-sale-filter';

export class ContractorFilterDto extends ClientWithSaleFilter {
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
}
