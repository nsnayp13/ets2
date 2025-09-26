import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BitrixProcessor } from './bitrix.processor';

@Module({
	imports: [ServiceModule, BullModule.registerQueue({ name: 'BITRIX' })],
	providers: [BitrixProcessor],
	exports: [BitrixProcessor],
})
export class BitrixModule {}
