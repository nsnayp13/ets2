import { configModule, CoreConfig, EnvConfigModule, BULL_QUEUES } from '@ets/config';
import { Module } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { TelegrafModule } from 'nestjs-telegraf';
import { TelegramUpdate } from './telegram.update';
import { BullModule } from '@nestjs/bullmq';
import { Telegraf } from 'telegraf';
import { DatabaseConfig, DataBaseModule } from '@ets/db-config';
import { TelegramProcessor } from './telegram.processor';
import { ServiceModule } from '@ets/service';
import { HttpModule } from '@nestjs/axios';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import { SalesNotifierService } from './sales-notifier.service';
import { ScheduleModule } from '@nestjs/schedule';
import { TelegramConfigModule } from '../config/telegram.config.module';
import { TelegramConfig } from '../config/telegram.config';

@Module({
	imports: [
		configModule,
		EnvConfigModule,
		TelegramConfigModule,
		HttpModule,
		MikroOrmModule.forRootAsync({
			driver: PostgreSqlDriver,
			imports: [DataBaseModule],
			inject: [DatabaseConfig],
			useFactory: (dbConfig: DatabaseConfig) => dbConfig.mikroOrmOptions(),
		}),
		BullModule.forRootAsync({
			imports: [EnvConfigModule],
			inject: [CoreConfig],
			useFactory: (coreConfig: CoreConfig) => ({
				connection: {
					host: coreConfig.redisHost,
					port: coreConfig.redisPort,
					password: coreConfig.redisPassword,
					username: coreConfig.redisUsername,
				},
			}),
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.TELEGRAM,
		}),

		ServiceModule,

		TelegrafModule.forRootAsync({
			imports: [TelegramConfigModule],
			inject: [TelegramConfig],
			useFactory: (telegramConfig: TelegramConfig) => ({
				token: telegramConfig.token,
			}),
		}),

		ScheduleModule.forRoot(),
	],
	providers: [
		{
			provide: Telegraf,
			inject: [TelegramConfig],
			useFactory: (telegramConfig: TelegramConfig) => new Telegraf(telegramConfig.token),
		},
		TelegramService,
		TelegramUpdate,
		TelegramProcessor,
		SalesNotifierService,
	],
	controllers: [],
	exports: [],
})
export class TelegramModule {}
