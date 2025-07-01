import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

import { ClientWithSaleFilter } from './with-sale-filter';

export class ClientFilterDto extends ClientWithSaleFilter {
	@ApiProperty({
		example: 1,
		type: 'number',
		description: 'ID',
		required: false,
	})
	@IsOptional()
	id?: number;
}
