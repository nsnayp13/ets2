import { BULL_QUEUES } from '@ets/config';
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ServiceModule } from '@ets/service';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import { OneSProcessor } from './1c.processor';
import { OutboxCronService } from './outbox.cron.service';
import { OneSOffersProcessor } from './1c-offers.processor';
import { OneSDocumentsProcessor } from './1c-documents.processor';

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
	providers: [OneSProcessor, OutboxCronService, OneSOffersProcessor, OneSDocumentsProcessor],
	exports: [OneSProcessor, OutboxCronService, OneSOffersProcessor, OneSDocumentsProcessor],
})
export class Worker1cModule {}
