import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { OzonProcessor } from './ozon.processor';

@Module({
	imports: [ServiceModule, BullModule.registerQueue({ name: BULL_QUEUES.OZON })],
	providers: [OzonProcessor],
	exports: [OzonProcessor],
})
export class OzonModule {}
