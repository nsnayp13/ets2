import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { CronService } from './cron.service';
import { ServiceModule } from '@ets/service';

/**
 * @description
 * Этот экземпляр воркера должен быть запущен только один раз
 **/
@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.LOYALTY }),
		BullModule.registerQueue({ name: BULL_QUEUES.OZON }),
		BullModule.registerQueue({ name: BULL_QUEUES.EMAIL_ATTACHMENTS }),
	],
	providers: [CronService],
	exports: [CronService],
})
export class CronModule {}
