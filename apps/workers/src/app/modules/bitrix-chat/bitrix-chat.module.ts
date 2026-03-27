import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { BitrixChatProcessor } from './bitrix-chat.processor';
import { BitrixChatHandlerService } from './services/bitrix-chat-handler.service';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({
			name: BULL_QUEUES.ORDERS_1C,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.BITRIX_CHAT,
			defaultJobOptions: {
				attempts: 5,
				backoff: { type: 'exponential', delay: 5000 },
				removeOnComplete: { count: 500 },
				removeOnFail: { count: 200 },
			},
		}),
	],
	providers: [BitrixChatProcessor, BitrixChatHandlerService],
	exports: [BitrixChatProcessor],
})
export class BitrixChatModule {}
