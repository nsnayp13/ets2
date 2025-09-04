import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsEnum, IsNotEmpty, IsNumber } from 'class-validator';
import { configValidationUtility } from './config-validation.utility';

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
			message: 'Set Env variable PORT, example: 3000',
		},
	)
	port: number = Number(this.configService.get('PORT'));

	@IsEnum(Environments, {
		message:
			'Set correct NODE_ENV value, available values: ' +
			configValidationUtility.getEnumValues(Environments).join(', '),
	})
	env: string = this.configService.get('NODE_ENV');

	@IsNotEmpty()
	redisHost: string = String(this.configService.get('REDIS_HOST'));

	@IsNumber()
	redisPort: number = Number(this.configService.get('REDIS_PORT'));

	@IsNotEmpty()
	redisPassword: string = String(this.configService.get('REDIS_PASSWORD'));

	@IsNotEmpty()
	redisUsername: string = String(this.configService.get('REDIS_USERNAME'));

	constructor(private configService: ConfigService<any, true>) {
		configValidationUtility.validateConfig(this);
	}
}
