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
	LeadEntity,
	LeadService,
	OdataService,
	ProductService,
	YadirectService,
} from '@ets/service';
import { BitrixProcessor } from './bitrix.processor';

import { CallProcessor } from './call.processor';

@Module({
	imports: [
		MikroOrmModule.forRoot(microOrmConfigDev),
		MikroOrmModule.forFeature([LeadEntity]),
		BullModule.forRoot({
			connection: {
				...RedisConfig,
			},
		}),

		BullModule.registerQueue({
			name: 'ORDERS',
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.YADIRECT,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.BITRIX,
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
		CronService,
		ProductService,
		YadirectService,
		HttpModule,
		OdataService,

		BitrixService,
		LeadService,
	],
})
export class AppModule {}
