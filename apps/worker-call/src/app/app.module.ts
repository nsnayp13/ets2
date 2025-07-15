import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES, RedisConfig } from '@ets/config';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { microOrmConfigDev } from '@ets/db-config';
import { LeadService, ServiceModule, CallService } from '@ets/service';
import { CallProcessor } from './call.processor';

@Module({
	imports: [
		ServiceModule,
		MikroOrmModule.forRoot(microOrmConfigDev),

		BullModule.forRoot({
			connection: {
				...RedisConfig,
			},
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.CALL,
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.BITRIX,
		}),

		BullModule.registerQueue({
			name: BULL_QUEUES.TRANSCRIBE,
		}),
	],
	controllers: [],
	providers: [CallProcessor, LeadService, CallService],
})
export class AppModule {}
