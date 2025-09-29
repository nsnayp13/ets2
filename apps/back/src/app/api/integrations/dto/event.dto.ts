import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsObject } from 'class-validator';
import { EventSubject } from '../../../../event/event-subject.enum';

export class EventDto {
	@ApiProperty({
		type: 'string',
		required: true,
		description: 'Тип события',
	})
	@IsString()
	type: string;

	@ApiProperty({
		type: 'string',
		required: true,
		enum: EventSubject,
		description: 'Домен события',
	})
	@IsEnum(EventSubject)
	domain: EventSubject;

	@ApiProperty({
		type: 'object',
		additionalProperties: true,
		description: 'Данные события',
	})
	@IsObject()
	payload: Record<string, any>;
}
