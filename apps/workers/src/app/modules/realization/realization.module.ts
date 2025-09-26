import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { RealizationProcessor } from './realization.processor';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.REALIZATIONS }),
		BullModule.registerQueue({ name: BULL_QUEUES.LOYALTY }),
	],
	providers: [RealizationProcessor],
	exports: [RealizationProcessor],
})
export class RealizationModule {}
