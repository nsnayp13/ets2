import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { OrderProcessor } from './order.processor';
import { SharedModule } from '../../shared/shared.module';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.ORDERS }),
		BullModule.registerQueue({ name: BULL_QUEUES.TELEGRAM }),
		BullModule.registerQueue({ name: BULL_QUEUES.ORDERS_1C }),
		SharedModule,
	],
	providers: [OrderProcessor],
	exports: [OrderProcessor],
})
export class OrderModule {}
