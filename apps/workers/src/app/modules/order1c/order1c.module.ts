import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Order1cProcessor } from './order1c.processor';
import { Order1cService } from './order1c.service';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.ORDERS_1C }),
		BullModule.registerQueue({ name: BULL_QUEUES.TELEGRAM }),
	],
	providers: [Order1cProcessor, Order1cService],
	exports: [Order1cProcessor],
})
export class Order1cModule {}
