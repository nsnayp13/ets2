import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { WinterraProcessor } from './winterra.processor';
import { ServiceModule } from '@ets/service';

@Module({
	imports: [ServiceModule, BullModule.registerQueue({ name: BULL_QUEUES.WINTERRA })],
	providers: [WinterraProcessor],
	exports: [WinterraProcessor],
})
export class WinterraModule {}
