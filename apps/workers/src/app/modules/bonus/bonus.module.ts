import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { BonusProcessor } from './bonus.processor';

@Module({
	imports: [ServiceModule, BullModule.registerQueue({ name: BULL_QUEUES.LOYALTY })],
	providers: [BonusProcessor],
	exports: [BonusProcessor],
})
export class BonusModule {}
