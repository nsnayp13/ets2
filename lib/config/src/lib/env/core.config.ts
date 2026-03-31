import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsEnum, IsNotEmpty, IsNumber } from 'class-validator';
import { configValidationUtility } from '../config-validation.utility';

export enum Environments {
	DEVELOPMENT = 'development',
	PRODUCTION = 'production',
	TESTING = 'testing',
}

// each module has it's own *.config.ts

@Injectable()
export class CoreConfig {
	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_BACK, example: 3000',
		},
	)
	portBack = Number(this.configService.get('PORT_BACK'));

	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_WORKERS, example: 3000',
		},
	)
	portWorkers = Number(this.configService.get('PORT_WORKERS'));

	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_BULL_BOARD, example: 3000',
		},
	)
	portBullBoard = Number(this.configService.get('PORT_BULL_BOARD'));

	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_WORKER_1C, example: 3000',
		},
	)
	portWorker1c = Number(this.configService.get('PORT_WORKER_1C'));

	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_WORKER_AVITO, example: 3000',
		},
	)
	portWorkerAvito = Number(this.configService.get('PORT_WORKER_AVITO'));

	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_TELEGRAM, example: 3000',
		},
	)
	portTelegram = Number(this.configService.get('PORT_TELEGRAM'));

	@IsEnum(Environments, {
		message:
			'Set correct NODE_ENV value, available values: ' +
			configValidationUtility.getEnumValues(Environments).join(', '),
	})
	env: string = this.configService.get<string>('NODE_ENV') ?? '';

	@IsNotEmpty()
	redisHost: string = this.configService.get<string>('REDIS_HOST') ?? '';

	@IsNumber()
	redisPort = Number(this.configService.get<string>('REDIS_PORT') ?? '');

	@IsNotEmpty()
	redisPassword: string = this.configService.get<string>('REDIS_PASSWORD') ?? '';

	@IsNotEmpty()
	redisUsername: string = this.configService.get<string>('REDIS_USERNAME') ?? '';

	@IsNotEmpty()
	emailFilesAddress: string = this.configService.get<string>('FILES_EMAIL_ADDRESS') ?? '';

	@IsNotEmpty()
	emailFilesPassword: string = this.configService.get<string>('FILES_EMAIL_PASSWORD') ?? '';

	@IsNotEmpty({ message: 'Set Env variable APP_URL, example: https://api.etsgroup.ru' })
	appUrl: string = this.configService.get<string>('APP_URL') ?? '';

	// MEDIA_URL опциональный, по умолчанию используется siteapi.etsgroup.ru для медиа-файлов
	mediaUrl: string = this.configService.get<string>('MEDIA_URL') ?? 'https://siteapi.etsgroup.ru';

	@IsNotEmpty({ message: 'Set Env variable FOLDER_NAS, example: nas' })
	folderNas: string = this.configService.get<string>('FOLDER_NAS') ?? '';

	@IsNotEmpty({ message: 'Set Env variable PROXY_ADDRESS, example: http://127.0.0.1:9090' })
	proxyAddress: string = this.configService.get<string>('PROXY_ADDRESS') ?? '';

	@IsNotEmpty({ message: 'Set Env variable CHATGPT_TOKEN, example: string' })
	chatgptToken: string = this.configService.get<string>('CHATGPT_TOKEN') ?? '';

	// AWS Textract configuration (optional - only needed for image processing)
	awsAccessKeyId: string = this.configService.get<string>('AWS_ACCESS_KEY_ID') ?? '';
	awsSecretAccessKey: string = this.configService.get<string>('AWS_SECRET_ACCESS_KEY') ?? '';
	awsRegion: string = this.configService.get<string>('AWS_REGION') ?? 'us-east-1';

	// @IsNotEmpty()
	// ONEC_ODATA_URL: string = this.configService.get<string>('ONEC_ODATA_URL') ?? '';

	// Константы для директорий
	readonly emailAttachmentsDir = 'uploads/pricelist_uploads/email_attachments';
	readonly csvDir = 'uploads/pricelist_uploads/scv';
	readonly jsonDir = 'uploads/pricelist_uploads/json';

	@IsNotEmpty()
	ONEC_ODATA_URL_KA: string = this.configService.get<string>('ONEC_ODATA_URL_KA') ?? '';

	@IsNotEmpty()
	ONEC_ODATA_URL_KA_WWW: string = this.configService.get<string>('ONEC_ODATA_URL_KA_WWW') ?? '';

	@IsNotEmpty()
	ONEC_ODATA_URL_KA_TEST_PEREHOD: string =
		this.configService.get<string>('ONEC_ODATA_URL_KA_TEST_PEREHOD') ?? '';

	@IsNotEmpty()
	ONEC_ODATA_URL_ALFA: string = this.configService.get<string>('ONEC_ODATA_URL_ALFA') ?? '';

	@IsNotEmpty()
	recoveryPasswordTtl: string = this.configService.get<string>('RECOVERY_PASSWORD_TTL') ?? '';

	constructor(private configService: ConfigService<any, true>) {
		configValidationUtility.validateConfig(this);
	}
}
