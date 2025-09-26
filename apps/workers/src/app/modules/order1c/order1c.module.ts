import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Order1cProcessor } from './order1c.processor';
import { SharedModule } from '../../shared/shared.module';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.ORDERS_1C }),
		BullModule.registerQueue({ name: BULL_QUEUES.TELEGRAM }),
		SharedModule,
	],
	providers: [Order1cProcessor],
	exports: [Order1cProcessor],
})
export class Order1cModule {}
