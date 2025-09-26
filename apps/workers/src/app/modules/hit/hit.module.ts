import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { HitProcessor } from './hit.processor';

@Module({
	imports: [ServiceModule, BullModule.registerQueue({ name: BULL_QUEUES.HIT })],
	providers: [HitProcessor],
	exports: [HitProcessor],
})
export class HitModule {}
