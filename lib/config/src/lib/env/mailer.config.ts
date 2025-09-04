import { Injectable } from '@nestjs/common';
import { IsBoolean, IsNotEmpty, IsNumber } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { configValidationUtility } from '../config-validation.utility';

@Injectable()
export class MailerConfig {
	@IsNotEmpty()
	host: string = String(this.configService.get('SMTP_YANDEX_HOST'));

	@IsNumber()
	port: number = Number(this.configService.get('SMTP_YANDEX_PORT'));

	@IsBoolean()
	secure: boolean =
		configValidationUtility.convertToBoolean(String(this.configService.get('MAIL_SECURE'))) ??
		this.port === 465;

	@IsNotEmpty()
	user: string = String(this.configService.get('SMTP_YANDEX_LOGIN'));

	@IsNotEmpty()
	pass: string = String(this.configService.get('SMTP_YANDEX_PASSWORD'));

	@IsNotEmpty()
	from: string = String(this.configService.get('NO_REPLY_ADDRESS'));

	constructor(private configService: ConfigService) {
		configValidationUtility.validateConfig(this);
	}
}

// SMTP (Yandex) настройки могут приходить как URL и/или как логин/пароль
// const yandexHost = process.env.SMTP_YANDEX_HOST;
// const yandexLogin = process.env.SMTP_YANDEX_LOGIN;
// const yandexPassword = process.env.SMTP_YANDEX_PASSWORD;

// let mailHost = process.env.MAIL_HOST || '127.0.0.1';
// let mailPort = Number(process.env.MAIL_PORT || 25);
// let mailSecure = process.env.MAIL_SECURE === 'true';

// if (yandexHost) {
// 	try {
// 		const hostString = /:\/\//.test(yandexHost) ? yandexHost : `smtp://${yandexHost}`;
// 		const url = new URL(hostString);
// 		mailHost = url.hostname || mailHost;
// 		mailPort = url.port ? Number(url.port) : mailPort;
// 		mailSecure = url.protocol === 'smtps:' || mailPort === 465 || mailSecure;
// 	} catch {
// 		mailHost = yandexHost;
// 		if (/465$/.test(yandexHost)) mailSecure = true;
// 	}
// }

// export const MailerConfig = {
// 	host: mailHost,
// 	port: mailPort,
// 	secure: mailSecure,
// 	auth:
// 		process.env.MAIL_USER && process.env.MAIL_PASS
// 			? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
// 			: yandexLogin && yandexPassword
// 				? { user: yandexLogin, pass: yandexPassword }
// 				: undefined,
// 	from: process.env.MAIL_FROM || 'no_reply@etsgroup.ru',
// };
