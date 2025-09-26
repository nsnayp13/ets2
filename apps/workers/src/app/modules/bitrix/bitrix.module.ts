import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { BitrixProcessor } from './bitrix.processor';

@Module({
	imports: [ServiceModule, BullModule.registerQueue({ name: BULL_QUEUES.BITRIX })],
	providers: [BitrixProcessor],
	exports: [BitrixProcessor],
})
export class BitrixModule {}
