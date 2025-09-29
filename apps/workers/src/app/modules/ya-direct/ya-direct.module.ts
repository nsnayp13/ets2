import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { YaDirectProcessor } from './ya-direct.processor';

@Module({
	imports: [ServiceModule, BullModule.registerQueue({ name: BULL_QUEUES.YADIRECT })],
	providers: [YaDirectProcessor],
	exports: [YaDirectProcessor],
})
export class YaDirectModule {}
