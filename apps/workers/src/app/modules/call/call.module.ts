import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { CallProcessor } from './call.processor';
import { ServiceModule } from '@ets/service';
import { BitrixModule } from '../bitrix/bitrix.module';

@Module({
	imports: [
		ServiceModule,
		BitrixModule,
		BullModule.registerQueue({ name: BULL_QUEUES.CALLS }),
		BullModule.registerQueue({ name: BULL_QUEUES.BITRIX }),
		BullModule.registerQueue({ name: BULL_QUEUES.WINTERRA }),
	],
	providers: [CallProcessor],
	exports: [CallProcessor],
})
export class CallModule {}
