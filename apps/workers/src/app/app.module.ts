import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES, RedisConfig } from '@ets/config';
import { OrderProcessor } from './order.processor';
import { HttpModule } from '@nestjs/axios';
import { YaDirectProcessor } from './ya-direct.processor';
import { CronService } from './cron.service';
import { ScheduleModule } from '@nestjs/schedule';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { microOrmConfigDev } from '@ets/db-config';
import {
	BitrixService,
	LeadService,
	ProductService,
	ServiceModule,
	YadirectService,
	RealizationService,
	LoyaltyService,
	BonusCalculationService,
	CallService,
} from '@ets/service';
import { BonusProcessor } from './bonus.processor';
import { OzonProcessor } from './ozon.processor';
import { AccountProcessor } from './account.processor';

@Module({
	imports: [
		ServiceModule,
		MikroOrmModule.forRoot(microOrmConfigDev),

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
		// BullModule.registerQueue({
		// 	name: BULL_QUEUES.OZON,
		// }),
		BullModule.registerQueue({
			name: BULL_QUEUES.ACCOUNT,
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
		CronService,
		ProductService,
		YadirectService,
		HttpModule,
		BitrixService,
		LeadService,
		RealizationService,
		LoyaltyService,
		BonusCalculationService,
		CallService,
	],
})
export class AppModule {}
