import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { MangoProcessor } from './mango.processor';
import { ServiceModule } from '@ets/service';
import { BitrixModule } from '../bitrix/bitrix.module';

@Module({
	imports: [
		ServiceModule,
		BitrixModule,
		BullModule.registerQueue({ name: BULL_QUEUES.MANGO }),
		BullModule.registerQueue({ name: BULL_QUEUES.BITRIX }),
	],
	providers: [MangoProcessor],
	exports: [MangoProcessor],
})
export class MangoModule {}
