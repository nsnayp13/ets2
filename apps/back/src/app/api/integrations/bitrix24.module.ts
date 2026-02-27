import { Module } from '@nestjs/common';
import { Bitrix24Controller } from './bitrix24.controller';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.BITRIX }),
		BullModule.registerQueue({ name: BULL_QUEUES.BITRIX_CHAT }),
	],
	controllers: [Bitrix24Controller],
	providers: [],
	exports: [],
})
export class Bitrix24Module {}
