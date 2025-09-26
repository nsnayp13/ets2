import { BULL_QUEUES } from '@ets/config';
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ServiceModule } from '@ets/service';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import { OneSProcessor } from './1c.processor';
import { OutboxCronService } from './outbox.cron.service';
import { OneSOffersProcessor } from './1c-offers.processor';

@Module({
	imports: [
		ServiceModule,
		HttpModule,
		ScheduleModule.forRoot(),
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
	],
	providers: [OneSProcessor, OutboxCronService, OneSOffersProcessor],
	exports: [OneSProcessor, OutboxCronService, OneSOffersProcessor],
})
export class Worker1cModule {}
