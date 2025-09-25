import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { UpdateLeadInterface, LEAD_STATUS } from '@ets/service';

export class UpdateLeadDto implements UpdateLeadInterface {
	@ApiProperty({ example: 'utm_source=google', description: 'UTM метка', required: false })
	@IsOptional()
	@IsString()
	utm?: string;

	@ApiProperty({ example: 'Москва', description: 'Регион', required: false })
	@IsOptional()
	@IsString()
	region?: string;

	@ApiProperty({ example: 79991234567, description: 'Телефон', required: false })
	@IsOptional()
	@IsNumber()
	phone?: number;

	@ApiProperty({ example: 1, description: 'ID пользователя', required: false })
	@IsOptional()
	@IsNumber()
	userId?: number;

	@ApiProperty({ example: 'Описание лида', description: 'Описание', required: false })
	@IsOptional()
	@IsString()
	description?: string;

	@ApiProperty({ example: LEAD_STATUS.NEW, description: 'Статус лида', required: false })
	@IsOptional()
	status?: LEAD_STATUS | null;
}
