import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES, RedisConfig } from '@ets/config';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { microOrmConfigDev } from '@ets/db-config';
import { ServiceModule } from '@ets/service';
import { AvitoProcessor } from './avito.processor';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
	imports: [
		ServiceModule,
		MikroOrmModule.forRoot(microOrmConfigDev),
		ScheduleModule.forRoot(),
		BullModule.forRoot({
			connection: {
				...RedisConfig,
			},
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.AVITO,
		}),
	],
	controllers: [],
	providers: [AvitoProcessor],
})
export class AppModule {}
