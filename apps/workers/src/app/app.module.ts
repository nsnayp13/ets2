import { configModule, BULL_QUEUES } from '@ets/config';
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { EnvConfigModule, MailerConfig, CoreConfig } from '@ets/config';
import { DataBaseModule, DatabaseConfig } from '@ets/db-config';
import { OrderProcessor } from './order.processor';
import { HttpModule } from '@nestjs/axios';
import { YaDirectProcessor } from './ya-direct.processor';
import { CronService } from './cron.service';
import { ScheduleModule } from '@nestjs/schedule';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import {
	BitrixService,
	LeadService,
	ProductService,
	ServiceModule,
	YadirectService,
	RealizationService,
	LoyaltyService,
	BonusCalculationService,
} from '@ets/service';
import { BonusProcessor } from './bonus.processor';
import { OzonProcessor } from './ozon.processor';
import { AccountProcessor } from './account.processor';
import { NotificationProcessor } from './notification.processor';
import { MailerModule } from '@nestjs-modules/mailer';
import { CallProcessor } from './call.processor';
import { HitProcessor } from './hit.processor';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';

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
	],
})
export class AppModule {}
