import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { configValidationUtility } from '../config-validation.utility';

@Injectable()
export class Bitrix24Config {
	@IsNotEmpty({ message: 'BITRIX24_DOMAIN is required for OAuth integration' })
	@IsString()
	domain: string = this.configService.get<string>('BITRIX24_DOMAIN') ?? '';

	@IsNotEmpty({ message: 'BITRIX24_CLIENT_ID is required for OAuth integration' })
	@IsString()
	clientId: string = this.configService.get<string>('BITRIX24_CLIENT_ID') ?? '';

	@IsNotEmpty({ message: 'BITRIX24_CLIENT_SECRET is required for OAuth integration' })
	@IsString()
	clientSecret: string = this.configService.get<string>('BITRIX24_CLIENT_SECRET') ?? '';

	// Токен для валидации входящих вебхуков от Битрикс24
	@IsString()
	webhookToken: string = this.configService.get<string>('BITRIX24_WEBHOOK_TOKEN') ?? '';

	// Bitrix ID постановщика/наблюдателя для задач о клиентах без покупок
	@IsOptional()
	@IsNumber()
	taskSupervisorBitrixId: number | null =
		this.configService.get<number>('BITRIX_TASK_SUPERVISOR_ID') ?? null;

	constructor(private configService: ConfigService<any, true>) {
		configValidationUtility.validateConfig(this);
	}
}
