import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BULL_QUEUES, RedisConfig } from '@ets/config';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { microOrmConfigDev } from '@ets/db-config';
import {
	ServiceModule,
	TaskService,
	HitService,
	ClientService,
	UserService,
	ProductService,
	ClientStatService,
} from '@ets/service';
import { HitProcessor } from './hit.processor';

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
			name: BULL_QUEUES.Events,
		}),
	],
	controllers: [],
	providers: [
		HitProcessor,
		TaskService,
		HitService,
		ClientService,
		UserService,
		ProductService,
		ClientStatService,
	],
})
export class AppModule {}
