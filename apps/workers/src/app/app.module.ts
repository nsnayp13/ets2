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

		// Конфигурация модулей с их очередями
		const moduleConfig = {
			[MODULE_NAMES.ORDER]: {
				class: OrderModule,
				queues: [BULL_QUEUES.ORDERS],
			},
			[MODULE_NAMES.ORDER_1C]: {
				class: Order1cModule,
				queues: [BULL_QUEUES.ORDERS_1C],
			},
			[MODULE_NAMES.ACCOUNT]: {
				class: AccountModule,
				queues: [BULL_QUEUES.ACCOUNT],
			},
			[MODULE_NAMES.BONUS]: {
				class: BonusModule,
				queues: [BULL_QUEUES.LOYALTY],
			},
			[MODULE_NAMES.YA_DIRECT]: {
				class: YaDirectModule,
				queues: [BULL_QUEUES.YADIRECT],
			},
			[MODULE_NAMES.OZON]: {
				class: OzonModule,
				queues: [BULL_QUEUES.OZON],
			},
			[MODULE_NAMES.WORKER_AVITO]: {
				class: WorkerAvitoModule,
				queues: [BULL_QUEUES.AVITO],
			},
			[MODULE_NAMES.NOTIFICATION]: {
				class: NotificationModule,
				queues: [BULL_QUEUES.NOTIFICATIONS, BULL_QUEUES.Events],
			},
			[MODULE_NAMES.TELEGRAM]: {
				class: TelegramModule,
				queues: [BULL_QUEUES.TELEGRAM],
			},
			[MODULE_NAMES.CALL]: {
				class: CallModule,
				queues: [BULL_QUEUES.CALLS],
			},
			[MODULE_NAMES.HIT]: {
				class: HitModule,
				queues: [BULL_QUEUES.HIT],
			},
			[MODULE_NAMES.REALIZATION]: {
				class: RealizationModule,
				queues: [BULL_QUEUES.REALIZATIONS],
			},
			[MODULE_NAMES.EMAIL_ATTACHMENT]: {
				class: EmailAttachmentModule,
				queues: [BULL_QUEUES.EMAIL_ATTACHMENTS],
			},
			[MODULE_NAMES.WORKER_1C]: {
				class: Worker1cModule,
				queues: [BULL_QUEUES.ONE_S, BULL_QUEUES.ONE_S_OFFERS_PROCESSING],
			},
			[MODULE_NAMES.BITRIX]: {
				class: BitrixModule,
				queues: [BULL_QUEUES.BITRIX],
			},
		};

		logger.debug(`Enabled modules: ${enabledModules}`);

		// Определяем какие модули загружать на основе прямого указания или всех модулей
		const modulesToLoad = enabledModules || Object.values(MODULE_NAMES);

		// Собираем уникальные очереди из загружаемых модулей
		const uniqueQueues = new Set<BULL_QUEUES>();
		for (const moduleName of modulesToLoad) {
			const config = moduleConfig[moduleName];
			if (config) {
				config.queues.forEach(queue => uniqueQueues.add(queue));
			}
		}

		// Создаем динамические регистрации очередей
		const queueRegistrations = Array.from(uniqueQueues).map(queue => {
			// Специальные настройки для определенных очередей
			const specialConfigs = {
				[BULL_QUEUES.NOTIFICATIONS]: {
					removeOnComplete: { count: 100 },
					removeOnFail: { count: 100 },
					attempts: 3,
					backoff: { type: 'exponential', delay: 5000 },
				},
				[BULL_QUEUES.EMAIL_ATTACHMENTS]: {
					removeOnComplete: 1000,
					removeOnFail: 1000,
					attempts: 3,
					backoff: { type: 'exponential', delay: 5000 },
				},
				[BULL_QUEUES.ONE_S]: {
					removeOnComplete: 150,
					removeOnFail: 100,
					attempts: 5,
					backoff: { type: 'exponential', delay: 30000 },
				},
				[BULL_QUEUES.ONE_S_OFFERS_PROCESSING]: {
					removeOnComplete: 100,
					removeOnFail: 100,
					attempts: 5,
					backoff: { type: 'exponential', delay: 30000 },
				},
			};

			return BullModule.registerQueue({
				name: queue,
				defaultJobOptions: specialConfigs[queue] || {},
			});
		});

		// Добавляем модули для загрузки
		const dynamicImports = modulesToLoad
			.map(moduleName => moduleConfig[moduleName]?.class)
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
				...queueRegistrations,
				HttpModule,
				ScheduleModule.forRoot(),
				SharedModule,
				...dynamicImports,
			],
			controllers: [],
			providers: [],
		};
	}
}
