import { BULL_QUEUES } from '@ets/config';
import { Module } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { TelegrafModule } from 'nestjs-telegraf';
import { TelegramUpdate } from './telegram.update';
import { BullModule } from '@nestjs/bullmq';
import { Telegraf } from 'telegraf';
import { TelegramProcessor } from './telegram.processor';
import { ServiceModule } from '@ets/service';
import { HttpModule } from '@nestjs/axios';
import { SalesNotifierService } from './sales-notifier.service';
import { SubordinateCallsReportService } from './subordinate-calls-report.service';
import { ScheduleModule } from '@nestjs/schedule';
import { TelegramConfigModule } from './config/telegram.config.module';
import { TelegramConfig } from './config/telegram.config';

@Module({
	imports: [
		TelegramConfigModule,
		HttpModule,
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
		SubordinateCallsReportService,
	],
	controllers: [],
	exports: [TelegramService, TelegramProcessor],
})
export class TelegramModule {}
