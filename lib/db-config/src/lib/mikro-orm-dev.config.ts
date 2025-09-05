import { Options, ReflectMetadataProvider } from '@mikro-orm/core';
import { Migrator } from '@mikro-orm/migrations';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import { ALL_ENTITIES } from '@ets/service';
import { IsNotEmpty, IsNumber } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';
import { configValidationUtility } from '@ets/config';

@Injectable()
export class DatabaseConfig {
	@IsNotEmpty()
	host: string = this.configService.get<string>('CFG_DB_HOST') ?? '';

	@IsNumber()
	port: number = Number(this.configService.get<string>('CFG_DB_PORT') ?? '');

	@IsNotEmpty()
	username: string = this.configService.get<string>('CFG_DB_USERNAME') ?? '';

	@IsNotEmpty()
	password: string = this.configService.get<string>('CFG_DB_PASSWORD') ?? '';

	@IsNotEmpty()
	dbName: string = this.configService.get<string>('CFG_DB_DATABASE') ?? '';

	constructor(private configService: ConfigService) {
		configValidationUtility.validateConfig(this);
	}

	mikroOrmOptions(): Options {
		return {
			extensions: [Migrator],
			driver: PostgreSqlDriver,
			host: this.host,
			port: this.port,
			user: this.username,
			password: this.password,
			dbName: this.dbName,
			entities: ALL_ENTITIES,
			forceUtcTimezone: false,
			timezone: '+03:00',
			pool: {
				min: 0,
				max: 100,
			},
			metadataProvider: ReflectMetadataProvider,
			debug: this.configService.get<string>('NODE_ENV') === 'development',
		};
	}
}
