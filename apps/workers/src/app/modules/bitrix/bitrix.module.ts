import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { BitrixProcessor } from './bitrix.processor';
import { BitrixCallHandlerService } from './services/bitrix-call-handler.service';
import { BitrixDealHandlerService } from './services/bitrix-deal-handler.service';
import { BitrixUserSyncService } from './services/bitrix-user-sync.service';
import { BitrixLeadHandlerService } from './services/bitrix-lead-handler.service';
import { BitrixLoyalClientsService } from './services/bitrix-loyal-clients.service';
import { BitrixOrderHandlerService } from './services/bitrix-order-handler.service';
import { BitrixMoveHandlerService } from './services/bitrix-move-handler.service';
import { BitrixPdzHandlerService } from './services/bitrix-pdz-handler.service';
import { BitrixPhoneUtils } from './utils/bitrix-phone.utils';
import { BitrixMappingUtils } from './utils/bitrix-mapping.utils';
import { BitrixFileUtils } from './utils/bitrix-file.utils';
import { BitrixMangoUtils } from './utils/bitrix-mango.utils';

/**
 * Bitrix Module
 *
 * @description Модуль для интеграции с Bitrix24.
 * Содержит процессор очереди и специализированные сервисы для различных операций.
 */
@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({
			name: BULL_QUEUES.BITRIX,
			defaultJobOptions: {
				attempts: 5,
				backoff: {
					type: 'exponential',
					delay: 10000,
				},
			},
		}),
	],
	providers: [
		// Processor (routing layer)
		BitrixProcessor,

		// Business Logic Services
		BitrixCallHandlerService,
		BitrixDealHandlerService,
		BitrixUserSyncService,
		BitrixLeadHandlerService,
		BitrixLoyalClientsService,
		BitrixOrderHandlerService,
		BitrixMoveHandlerService,
		BitrixPdzHandlerService,

		// Utilities
		BitrixPhoneUtils,
		BitrixMappingUtils,
		BitrixFileUtils,
		BitrixMangoUtils,
	],
	exports: [
		BitrixProcessor,
		BitrixCallHandlerService,
		BitrixDealHandlerService,
		BitrixUserSyncService,
		BitrixLeadHandlerService,
		BitrixLoyalClientsService,
		BitrixOrderHandlerService,
		BitrixMoveHandlerService,
		BitrixPdzHandlerService,
		BitrixMangoUtils,
	],
})
export class BitrixModule {}
