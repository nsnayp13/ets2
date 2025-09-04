import { configModule, BULL_QUEUES, RedisConfig } from '@ets/config';
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { OrderProcessor } from './order.processor';
import { HttpModule } from '@nestjs/axios';
import { YaDirectProcessor } from './ya-direct.processor';
import { CronService } from './cron.service';
import { ScheduleModule } from '@nestjs/schedule';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { DataBaseModule, DatabaseConfig } from '@ets/db-config';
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
import { EmailProcessor } from './email.processor';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailerConfig } from '@ets/config';
import { CallProcessor } from './call.processor';
import { HitProcessor } from './hit.processor';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';

@Module({
	imports: [
		configModule,
		ServiceModule,
		MikroOrmModule.forRootAsync({
			driver: PostgreSqlDriver,
			imports: [DataBaseModule],
			inject: [DatabaseConfig],
			useFactory: (dbConfig: DatabaseConfig) => dbConfig.mikroOrmOptions(),
		}),
		MailerModule.forRoot({
			transport: {
				host: MailerConfig.host,
				port: MailerConfig.port,
				secure: MailerConfig.secure,
				auth: MailerConfig.auth,
			},
			defaults: {
				from: MailerConfig.from,
			},
		}),

		BullModule.forRoot({
			connection: {
				...RedisConfig,
			},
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
		EmailProcessor,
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
