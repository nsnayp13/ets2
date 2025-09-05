import { Injectable } from '@nestjs/common';
import { IsNotEmpty } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { configValidationUtility } from '@ets/config';

@Injectable()
export class TelegramConfig {
	@IsNotEmpty()
	token: string = this.configService.get<string>('TELEGRAM_TOKEN') ?? '';

	constructor(private configService: ConfigService) {
		configValidationUtility.validateConfig(this);
	}
}
