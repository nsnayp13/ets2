import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES, RedisConfig } from '@ets/config';

@Module({
	imports: [
		BullModule.forRoot({
			connection: {
				...RedisConfig,
			},
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.HIT,
		}),
	],
	controllers: [],
	providers: [
	],
})
export class AppModule {}
