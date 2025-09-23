import { configModule, BULL_QUEUES } from '@ets/config';
import { DynamicModule, Logger, Module } from '@nestjs/common';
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

@Module({})
export class AppModule {
	static forRoot(enabledQueues?: string[]): DynamicModule {
		const logger = new Logger(AppModule.name);
		// Маппинг очередей на процессоры
		const queueProvidersMap: Partial<Record<BULL_QUEUES, any[]>> = {
			[BULL_QUEUES.ORDERS]: [OrderProcessor],
			[BULL_QUEUES.YADIRECT]: [YaDirectProcessor],
			[BULL_QUEUES.LOYALTY]: [BonusProcessor],
			[BULL_QUEUES.OZON]: [OzonProcessor],
			[BULL_QUEUES.ACCOUNT]: [AccountProcessor],
			[BULL_QUEUES.NOTIFICATIONS]: [NotificationProcessor],
			[BULL_QUEUES.CALLS]: [CallProcessor],
			[BULL_QUEUES.HIT]: [HitProcessor],
			[BULL_QUEUES.EMAIL_ATTACHMENTS]: [EmailAttachmentProcessor, EmailWatcherService],
			[BULL_QUEUES.ORDERS_1C]: [Order1cProcessor],
		};

		logger.debug(`Enabled queues: ${enabledQueues}`);

		// Определяем какие очереди и процессоры загружать
		const queuesToLoad = enabledQueues || Object.values(BULL_QUEUES);
		const providersToLoad: Set<any> = new Set();

		// Добавляем процессоры и регистрации очередей
		queuesToLoad.forEach(queueName => {
			const providers = queueProvidersMap[queueName];
			if (providers) providers.map(p => providersToLoad.add(p));
		});

		return {
			module: AppModule,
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
					defaultJobOptions: {
						removeOnComplete: 1000,
						removeOnFail: 1000,
						attempts: 3,
						backoff: { type: 'exponential', delay: 5000 },
					},
				}),
				BullModule.registerQueue({
					name: BULL_QUEUES.ORDERS_1C,
				}),
				HttpModule,
				ScheduleModule.forRoot(),
			],
			controllers: [],
			providers: [
				...Array.from(providersToLoad),
				...[
					CronService,
					ProductService,
					YadirectService,
					BitrixService,
					LeadService,
					RealizationService,
					LoyaltyService,
					BonusCalculationService,
					NasFilePreviewService,
					ChatGptColumnDetectorService,
					OdataBuilderService,
				],
			],
		};
	}
}
