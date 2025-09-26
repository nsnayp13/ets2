import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { NotificationProcessor } from './notification.processor';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue(
			{ name: BULL_QUEUES.NOTIFICATIONS },
			{ name: BULL_QUEUES.TELEGRAM },
		),
	],
	providers: [NotificationProcessor],
	exports: [NotificationProcessor],
})
export class NotificationModule {}
