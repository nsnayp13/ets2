import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES, RedisConfig } from '@ets/config';
import { ODataService, OutboxTaskService, ServiceModule } from '@ets/service';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { microOrmConfigDev } from '@ets/db-config';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import { OneSProcessor } from './1c.processor';

@Module({
	imports: [
		ServiceModule,
		HttpModule,
		ScheduleModule.forRoot(),
		MikroOrmModule.forRoot(microOrmConfigDev),
		BullModule.forRoot({
			connection: {
				...RedisConfig,
			},
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.ONE_S,
		}),
	],
	controllers: [],
	providers: [OutboxTaskService, ODataService, OneSProcessor],
})
export class AppModule {}
