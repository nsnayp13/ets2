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

@Module({})
export class AppModule {
	static forRoot(enabledModules?: string[]): DynamicModule {
		const logger = new Logger(AppModule.name);

		// Маппинг очередей на модули
		const queueModuleMap: Partial<Record<BULL_QUEUES, string>> = {
			[BULL_QUEUES.ORDERS]: 'order',
			[BULL_QUEUES.ORDERS_1C]: 'order1c',
			[BULL_QUEUES.ACCOUNT]: 'account',
			[BULL_QUEUES.LOYALTY]: 'bonus',
			[BULL_QUEUES.YADIRECT]: 'ya-direct',
			[BULL_QUEUES.OZON]: 'ozon',
			[BULL_QUEUES.AVITO]: 'worker-avito',
			[BULL_QUEUES.NOTIFICATIONS]: 'notification',
			[BULL_QUEUES.TELEGRAM]: 'telegram',
			[BULL_QUEUES.CALLS]: 'call',
			[BULL_QUEUES.HIT]: 'hit',
			[BULL_QUEUES.REALIZATIONS]: 'realization',
			[BULL_QUEUES.EMAIL_ATTACHMENTS]: 'email-attachment',
			[BULL_QUEUES.ONE_S]: 'worker-1c',
			[BULL_QUEUES.ONE_S_OFFERS_PROCESSING]: 'worker-1c',
		};

		logger.debug(`Enabled modules: ${enabledModules}`);

		// Определяем какие модули загружать на основе очередей или прямого указания
		const modulesToLoad =
			enabledModules || this.getModulesFromQueues(Object.values(BULL_QUEUES), queueModuleMap);

		// Добавляем модули для загрузки
		const dynamicImports: any[] = [];
		if (modulesToLoad.includes('order')) dynamicImports.push(OrderModule);
		if (modulesToLoad.includes('order1c')) dynamicImports.push(Order1cModule);
		if (modulesToLoad.includes('account')) dynamicImports.push(AccountModule);
		if (modulesToLoad.includes('bonus')) dynamicImports.push(BonusModule);
		if (modulesToLoad.includes('ya-direct')) dynamicImports.push(YaDirectModule);
		if (modulesToLoad.includes('ozon')) dynamicImports.push(OzonModule);
		if (modulesToLoad.includes('bitrix')) dynamicImports.push(BitrixModule);
		if (modulesToLoad.includes('notification')) dynamicImports.push(NotificationModule);
		if (modulesToLoad.includes('telegram')) dynamicImports.push(TelegramModule);
		if (modulesToLoad.includes('worker-1c')) dynamicImports.push(Worker1cModule);
		if (modulesToLoad.includes('worker-avito')) dynamicImports.push(WorkerAvitoModule);
		if (modulesToLoad.includes('hit')) dynamicImports.push(HitModule);
		if (modulesToLoad.includes('call')) dynamicImports.push(CallModule);
		if (modulesToLoad.includes('realization')) dynamicImports.push(RealizationModule);
		if (modulesToLoad.includes('email-attachment')) dynamicImports.push(EmailAttachmentModule);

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
		queueModuleMap: Partial<Record<string, string>>,
	): string[] {
		const modules = new Set<string>();
		for (const queue of queues) {
			const module = queueModuleMap[queue as keyof typeof queueModuleMap];
			if (module) {
				modules.add(module);
			}
		}
		return Array.from(modules);
	}
}
