import { configModule, BULL_QUEUES } from '@ets/config';
import { DynamicModule, Logger, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { EnvConfigModule, MailerConfig, CoreConfig } from '@ets/config';
import { DataBaseModule, DatabaseConfig } from '@ets/db-config';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import { ServiceModule } from '@ets/service';
import { MailerModule } from '@nestjs-modules/mailer';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';

// Импорт модулей процессоров
import { OrderModule } from './modules/order/order.module';
import { Order1cModule } from './modules/order1c/order1c.module';
import { AccountModule } from './modules/account/account.module';
import { BonusModule } from './modules/bonus/bonus.module';
import { YaDirectModule } from './modules/ya-direct/ya-direct.module';
import { OzonModule } from './modules/ozon/ozon.module';
import { BitrixModule } from './modules/bitrix/bitrix.module';
import { NotificationModule } from './modules/notification/notification.module';
import { HitModule } from './modules/hit/hit.module';
import { CallModule } from './modules/call/call.module';
import { RealizationModule } from './modules/realization/realization.module';
import { EmailAttachmentModule } from './modules/email-attachment/email-attachment.module';
import { SharedModule } from './shared/shared.module';
import { TelegramModule } from './modules/telegram/telegram.module';
import { BullBoardCustomModule } from './modules/bull-board/bull-board.module';
import { Worker1cModule } from './modules/worker-1c/worker-1c.module';
import { WorkerAvitoModule } from './modules/worker-avito/worker-avito.module';
import { MODULE_NAMES } from './enums/module-names.enum';

@Module({})
export class AppModule {
	static forRoot(enabledModules?: string[]): DynamicModule {
		const logger = new Logger(AppModule.name);

		// Единый маппинг очередей на модули и их классы
		const queueModuleConfig = {
			[BULL_QUEUES.ORDERS]: {
				module: MODULE_NAMES.ORDER,
				class: OrderModule,
			},
			[BULL_QUEUES.ORDERS_1C]: {
				module: MODULE_NAMES.ORDER_1C,
				class: Order1cModule,
			},
			[BULL_QUEUES.ACCOUNT]: {
				module: MODULE_NAMES.ACCOUNT,
				class: AccountModule,
			},
			[BULL_QUEUES.LOYALTY]: {
				module: MODULE_NAMES.BONUS,
				class: BonusModule,
			},
			[BULL_QUEUES.YADIRECT]: {
				module: MODULE_NAMES.YA_DIRECT,
				class: YaDirectModule,
			},
			[BULL_QUEUES.OZON]: {
				module: MODULE_NAMES.OZON,
				class: OzonModule,
			},
			[BULL_QUEUES.AVITO]: {
				module: MODULE_NAMES.WORKER_AVITO,
				class: WorkerAvitoModule,
			},
			[BULL_QUEUES.NOTIFICATIONS]: {
				module: MODULE_NAMES.NOTIFICATION,
				class: NotificationModule,
			},
			[BULL_QUEUES.TELEGRAM]: {
				module: MODULE_NAMES.TELEGRAM,
				class: TelegramModule,
			},
			[BULL_QUEUES.CALLS]: {
				module: MODULE_NAMES.CALL,
				class: CallModule,
			},
			[BULL_QUEUES.HIT]: {
				module: MODULE_NAMES.HIT,
				class: HitModule,
			},
			[BULL_QUEUES.REALIZATIONS]: {
				module: MODULE_NAMES.REALIZATION,
				class: RealizationModule,
			},
			[BULL_QUEUES.EMAIL_ATTACHMENTS]: {
				module: MODULE_NAMES.EMAIL_ATTACHMENT,
				class: EmailAttachmentModule,
			},
			[BULL_QUEUES.ONE_S]: {
				module: MODULE_NAMES.WORKER_1C,
				class: Worker1cModule,
			},
			[BULL_QUEUES.ONE_S_OFFERS_PROCESSING]: {
				module: MODULE_NAMES.WORKER_1C,
				class: Worker1cModule,
			},
			[BULL_QUEUES.BITRIX]: {
				module: MODULE_NAMES.BITRIX,
				class: BitrixModule,
			},
			[BULL_QUEUES.Events]: {
				module: MODULE_NAMES.NOTIFICATION,
				class: NotificationModule,
			},
		};

		logger.debug(`Enabled modules: ${enabledModules}`);

		// Определяем какие модули загружать на основе очередей или прямого указания
		const modulesToLoad = this.getModulesFromQueues(
			enabledModules || Object.values(BULL_QUEUES),
			queueModuleConfig,
		);

		// Добавляем модули для загрузки
		const dynamicImports = modulesToLoad
			.map(moduleName => {
				const config = Object.values(queueModuleConfig).find(c => c.module === moduleName);
				return config?.class;
			})
			.filter(Boolean);

		// BullBoard всегда загружается для мониторинга очередей
		dynamicImports.push(BullBoardCustomModule);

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
				BullModule.registerQueue({
					name: BULL_QUEUES.ONE_S,
					defaultJobOptions: {
						removeOnComplete: 150,
						removeOnFail: 100,
						attempts: 5,
						backoff: {
							type: 'exponential',
							delay: 30000,
						},
					},
				}),
				BullModule.registerQueue({
					name: BULL_QUEUES.ONE_S_OFFERS_PROCESSING,
					defaultJobOptions: {
						removeOnComplete: 100,
						removeOnFail: 100,
						attempts: 5,
						backoff: {
							type: 'exponential',
							delay: 30000,
						},
					},
				}),
				HttpModule,
				ScheduleModule.forRoot(),
				SharedModule,
				...dynamicImports,
			],
			controllers: [],
			providers: [],
		};
	}

	private static getModulesFromQueues(
		queues: string[],
		queueModuleConfig: Record<BULL_QUEUES, { module: MODULE_NAMES; class: any }>,
	): MODULE_NAMES[] {
		const modules = new Set<MODULE_NAMES>();
		for (const queue of queues) {
			const config = queueModuleConfig[queue as keyof typeof queueModuleConfig];
			if (config) {
				modules.add(config.module);
			}
		}
		return Array.from(modules);
	}
}
