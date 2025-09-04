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
	portBack: number = Number(this.configService.get('PORT_BACK'));

	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_WORKERS, example: 3000',
		},
	)
	portWorkers: number = Number(this.configService.get('PORT_WORKERS'));

	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_BULL_BOARD, example: 3000',
		},
	)
	portBullBoard: number = Number(this.configService.get('PORT_BULL_BOARD'));

	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_WORKER_1C, example: 3000',
		},
	)
	portWorker1c: number = Number(this.configService.get('PORT_WORKER_1C'));

	@IsNumber(
		{},
		{
			message: 'Set Env variable PORT_WORKER_AVITO, example: 3000',
		},
	)
	portWorkerAvito: number = Number(this.configService.get('PORT_WORKER_AVITO'));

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
