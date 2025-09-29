import { Injectable } from '@nestjs/common';
import { IsBoolean, IsNotEmpty, IsNumber } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { configValidationUtility } from '../config-validation.utility';

@Injectable()
export class MailerConfig {
	@IsNotEmpty()
	host: string =
		this.configService.get<string>('SMTP_YANDEX_HOST')?.replace(/^smtp:\/\//, '') ?? '';

	@IsNumber()
	port: number = Number(this.configService.get<string>('SMTP_YANDEX_PORT') ?? '');

	@IsBoolean()
	secure: boolean =
		configValidationUtility.convertToBoolean(String(this.configService.get('MAIL_SECURE'))) ??
		this.port === 465;

	@IsNotEmpty()
	user: string = this.configService.get<string>('SMTP_YANDEX_LOGIN') ?? '';

	@IsNotEmpty()
	pass: string = this.configService.get<string>('SMTP_YANDEX_PASSWORD') ?? '';

	@IsNotEmpty()
	from: string = this.configService.get<string>('NO_REPLY_ADDRESS') ?? '';

	constructor(private configService: ConfigService) {
		// Логируем конфигурацию для отладки (без пароля)
		console.log(
			`MailerConfig: host=${this.host}, port=${this.port}, secure=${this.secure}, user=${this.user}, from=${this.from}`,
		);
		configValidationUtility.validateConfig(this);
	}
}
