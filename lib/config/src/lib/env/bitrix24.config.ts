import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsOptional, IsString } from 'class-validator';
import { configValidationUtility } from '../config-validation.utility';

@Injectable()
export class Bitrix24Config {
	@IsOptional()
	@IsString()
	domain: string = this.configService.get<string>('BITRIX24_DOMAIN') ?? '';

	@IsOptional()
	@IsString()
	clientId: string = this.configService.get<string>('BITRIX24_CLIENT_ID') ?? '';

	@IsOptional()
	@IsString()
	clientSecret: string = this.configService.get<string>('BITRIX24_CLIENT_SECRET') ?? '';

	@IsOptional()
	@IsString()
	webhookUrl: string = this.configService.get<string>('BITRIX24_WEBHOOK_URL') ?? '';

	@IsOptional()
	@IsString()
	accessToken: string = this.configService.get<string>('BITRIX24_ACCESS_TOKEN') ?? '';

	constructor(private configService: ConfigService<any, true>) {
		configValidationUtility.validateConfig(this);
	}
}
