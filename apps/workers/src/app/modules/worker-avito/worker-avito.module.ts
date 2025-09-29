import { BULL_QUEUES } from '@ets/config';
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ServiceModule } from '@ets/service';
import { AvitoProcessor } from './avito.processor';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
	imports: [
		ServiceModule,
		ScheduleModule.forRoot(),
		BullModule.registerQueue({
			name: BULL_QUEUES.AVITO,
		}),
	],
	providers: [AvitoProcessor],
	exports: [AvitoProcessor],
})
export class WorkerAvitoModule {}
