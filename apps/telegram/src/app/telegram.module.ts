import { Module } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { TelegrafModule } from 'nestjs-telegraf';
import { TelegramUpdate } from './telegram.update';
import { TelegramController } from './telegram.controller';
import { BullModule } from '@nestjs/bullmq';
import { RedisConfig, TelegramToken } from '@ets/config';
import { Telegraf } from 'telegraf';
import { TelegramProcessor } from './telegram.processor';
import {ALL_ENTITIES, ServiceModule} from '@ets/service';
import { HttpModule } from '@nestjs/axios';
import {MikroOrmModule} from "@mikro-orm/nestjs";
import {microOrmConfigDev} from "@ets/db-config";

@Module({
	imports: [
		HttpModule,
    MikroOrmModule.forRoot(microOrmConfigDev),
    MikroOrmModule.forFeature(ALL_ENTITIES),
		BullModule.forRoot({
			connection: {
				...RedisConfig,
			},
		}),

		BullModule.registerQueue({
			name: 'TELEGRAM',
		}),

		ServiceModule,

		TelegrafModule.forRoot({
			token: TelegramToken,
			// include: [TelegramModule],
		}),
	],
	providers: [
		{
			provide: Telegraf,
			useFactory: () => {
				return new Telegraf(TelegramToken);
			},
		},

		TelegramService,
		TelegramUpdate,
		TelegramProcessor,
	],
	controllers: [TelegramController],
	exports: [],
})
export class TelegramModule {}
