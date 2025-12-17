import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsNotEmpty, IsString } from 'class-validator';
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

	// Токены теперь хранятся в базе данных, не нужны в env

	/** Токен для валидации входящих вебхуков от Битрикс24 */
	@IsString()
	webhookToken: string = this.configService.get<string>('BITRIX24_WEBHOOK_TOKEN') ?? '';

	constructor(private configService: ConfigService<any, true>) {
		configValidationUtility.validateConfig(this);
	}
}
