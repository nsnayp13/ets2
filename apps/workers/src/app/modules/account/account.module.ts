import { Module } from '@nestjs/common';
import { ServiceModule } from '@ets/service';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { AccountProcessor } from './account.processor';
import { SharedModule } from '../../shared/shared.module';

@Module({
	imports: [
		ServiceModule,
		BullModule.registerQueue({ name: BULL_QUEUES.ACCOUNT }),
		BullModule.registerQueue({ name: BULL_QUEUES.NOTIFICATIONS }),
		SharedModule,
	],
	providers: [AccountProcessor],
	exports: [AccountProcessor],
})
export class AccountModule {}
