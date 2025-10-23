import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { BitrixProcessor } from './bitrix.processor';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({
			name: BULL_QUEUES.BITRIX,
			defaultJobOptions: {
				attempts: 5,
				backoff: {
					type: 'exponential',
					delay: 10000,
				},
			},
		}),
	],
	providers: [BitrixProcessor],
	exports: [BitrixProcessor],
})
export class BitrixModule {}
