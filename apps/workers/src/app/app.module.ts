import { configModule, BULL_QUEUES } from '@ets/config';
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { EnvConfigModule, MailerConfig, CoreConfig } from '@ets/config';
import { DataBaseModule, DatabaseConfig } from '@ets/db-config';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { OrderProcessor } from './order.processor';
import { HttpModule } from '@nestjs/axios';
import { YaDirectProcessor } from './ya-direct.processor';
import { CronService } from './cron.service';
import { EmailWatcherService } from './email-watcher.service';
import { EmailAttachmentProcessor } from './email-attachment.processor';
import { ScheduleModule } from '@nestjs/schedule';
import {
	BitrixService,
	LeadService,
	ProductService,
	ServiceModule,
	YadirectService,
	RealizationService,
	LoyaltyService,
	BonusCalculationService,
	OdataBuilderService,
} from '@ets/service';
import { BonusProcessor } from './bonus.processor';
import { OzonProcessor } from './ozon.processor';
import { AccountProcessor } from './account.processor';
import { NotificationProcessor } from './notification.processor';
import { MailerModule } from '@nestjs-modules/mailer';
import { CallProcessor } from './call.processor';
import { HitProcessor } from './hit.processor';
import { NasFilePreviewService } from './nas-file-preview.service';
import { ChatGptColumnDetectorService } from './chatgpt-column-detector.service';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import { Order1cProcessor } from './order1c.processor';

@Module({
	imports: [
		configModule,
		EnvConfigModule,
		ServiceModule,
		MikroOrmModule.forRootAsync({
			driver: PostgreSqlDriver,
			imports: [DataBaseModule],
			inject: [DatabaseConfig],
			useFactory: (dbConfig: DatabaseConfig) => dbConfig.mikroOrmOptions(),
		}),
		MailerModule.forRootAsync({
			imports: [EnvConfigModule],
			inject: [MailerConfig],
			useFactory: (mailerConfig: MailerConfig) => ({
				transport: {
					host: mailerConfig.host,
					port: mailerConfig.port,
					secure: mailerConfig.secure,
					auth: {
						user: mailerConfig.user,
						pass: mailerConfig.pass,
					},
				},
				defaults: { from: mailerConfig.from },
			}),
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
					// повышаем устойчивость соединения
					maxRetriesPerRequest: null,
					retryStrategy: (times: number) => Math.min(times * 500, 10000),
					enableReadyCheck: true,
					reconnectOnError: (err: Error) => {
						const message = err.message.toLowerCase();
						return (
							message.includes('read only') ||
							message.includes('econnreset') ||
							message.includes('socket closed')
						);
					},
				},
			}),
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.ORDERS,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.YADIRECT,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.LOYALTY,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.OZON,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.ACCOUNT,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.NOTIFICATIONS,
			defaultJobOptions: {
				removeOnComplete: { count: 100 },
				removeOnFail: { count: 100 },
				attempts: 3,
				backoff: { type: 'exponential', delay: 5000 },
			},
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.CALLS,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.HIT,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.TELEGRAM,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.Events,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.EMAIL_ATTACHMENTS,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.ORDERS_1C,
		}),
		HttpModule,
		ScheduleModule.forRoot(),
	],
	controllers: [],
	providers: [
		OrderProcessor,
		YaDirectProcessor,
		BonusProcessor,
		OzonProcessor,
		AccountProcessor,
		NotificationProcessor,
		CronService,
		EmailWatcherService,
		EmailAttachmentProcessor,
		ProductService,
		YadirectService,
		HttpModule,
		BitrixService,
		LeadService,
		RealizationService,
		LoyaltyService,
		BonusCalculationService,
		CallProcessor,
		HitProcessor,
		NasFilePreviewService,
		ChatGptColumnDetectorService,
		Order1cProcessor,
		OdataBuilderService,
	],
})
export class AppModule {}
