import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES, RedisConfig } from '@ets/config';
import { OrderProcessor } from './order.processor';
import { HttpModule } from '@nestjs/axios';
import { YaDirectProcessor } from './ya-direct.processor';
import { CronService } from './cron.service';
import { ScheduleModule } from '@nestjs/schedule';
import { MikroOrmModule } from '@mikro-orm/nestjs';

import {
	BitrixService,
	CustomerService,
	OdataService,
	ProductService,
	YadirectService,
} from '@ets/service';
import { BitrixProcessor } from './bitrix.processor';
import mikroOrmDevConfig from '../../../../lib/db-config/src/lib/mikro-orm-dev.config';
import { CallProcessor } from './call.processor';
import { LeadService } from '../../../../lib/service/src/lib/service/client/lead/lead.service';
import { LeadEntity } from '../../../../lib/service/src/lib/service/client/lead/entities/lead.entity';

@Module({
	imports: [
		MikroOrmModule.forRoot(mikroOrmDevConfig),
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
	controllers: [AppController],
	providers: [
		CallProcessor,
		AppService,
		OrderProcessor,
		YaDirectProcessor,
		BitrixProcessor,
		CronService,
		ProductService,
		YadirectService,
		HttpModule,
		OdataService,
		CustomerService,
		BitrixService,
		LeadService,
	],
})
export class AppModule {}
