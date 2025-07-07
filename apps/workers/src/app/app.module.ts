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
import { BitrixProcessor } from './bitrix.processor';
import { CallProcessor } from './call.processor';
import { RealizationProcessor } from './realization.processor';
import { BonusProcessor } from './bonus.processor';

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
			name: 'ORDERS',
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.CALL,
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.YADIRECT,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.BITRIX,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.REALIZATIONS,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.BONUS,
		}),
		HttpModule,
		ScheduleModule.forRoot(),
	],
	controllers: [],
	providers: [
		CallProcessor,
		OrderProcessor,
		YaDirectProcessor,
		BitrixProcessor,
		RealizationProcessor,
		BonusProcessor,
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
