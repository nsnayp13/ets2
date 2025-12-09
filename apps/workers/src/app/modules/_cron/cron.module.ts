import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { CronService } from './cron.service';
import { ServiceModule } from '@ets/service';
import { BitrixModule } from '../bitrix/bitrix.module';
import { BitrixLoyalClientsService } from '../bitrix/services/bitrix-loyal-clients.service';

/**
 * @description
 * Этот экземпляр воркера должен быть запущен только один раз
 **/
@Module({
	imports: [
		ServiceModule,
		BitrixModule,
		BullModule.registerQueue({ name: BULL_QUEUES.LOYALTY }),
		BullModule.registerQueue({ name: BULL_QUEUES.OZON }),
		BullModule.registerQueue({ name: BULL_QUEUES.PRICELIST_UPLOADS }),
		BullModule.registerQueue({ name: BULL_QUEUES.BITRIX }),
	],
	providers: [
		CronService,
		BitrixLoyalClientsService, // Используется только в CronService
	],
	exports: [CronService],
})
export class CronModule {}
