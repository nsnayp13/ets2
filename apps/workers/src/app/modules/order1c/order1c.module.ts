import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Order1cProcessor } from './order1c.processor';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.ORDERS_1C }),
		BullModule.registerQueue({ name: BULL_QUEUES.TELEGRAM }),
	],
	providers: [Order1cProcessor],
	exports: [Order1cProcessor],
})
export class Order1cModule {}
