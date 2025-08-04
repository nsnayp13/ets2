import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsObject, IsString } from 'class-validator';

export enum EventSubject {
	Order = 'order',
	Realization = 'realization',
	HitProduct = 'hitProduct',
	Call = 'call',
	Hit = 'hit',
	Zabbix = 'zabbix',
	Transcribe = 'transcribe',
	RequestCallback = 'requestCallback',
	Account = 'account',
}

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
	payload: any;
}
