import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { LEAD_STATUS } from '../entities/lead-status.enum';

export class CreateLeadDto {
	@ApiProperty({ example: '2024-02-06T12:00:00Z', description: 'Дата создания' })
	@IsNotEmpty()
	dateCreate: Date;

	@ApiProperty({ example: 'utm_source=google', description: 'UTM метка', required: false })
	@IsOptional()
	@IsString()
	utm?: string;

	@ApiProperty({ example: 'Москва', description: 'Регион', required: false })
	@IsOptional()
	@IsString()
	region?: string;

	@ApiProperty({ example: 79991234567, description: 'Телефон' })
	@IsNotEmpty()
	@IsNumber()
	phone: number;

	@ApiProperty({ example: 1, description: 'ID пользователя' })
	@IsNotEmpty()
	@IsNumber()
	userId: number;

	@ApiProperty({ example: 'Описание лида', description: 'Описание', required: false })
	@IsOptional()
	@IsString()
	description?: string;

	@ApiProperty({ example: LEAD_STATUS.NEW, description: 'Статус лида', required: false })
	@IsOptional()
	status?: LEAD_STATUS | null;
}
