import { configModule, EnvConfigModule, BULL_QUEUES, CoreConfig } from '@ets/config';
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
import { BullBoardConfig } from '../config/bull-board.config';
import { BullBoardConfigModule } from '../config/bull-board-config.module';
const basicAuth = require('express-basic-auth');

@Module({
	imports: [
		configModule,
		EnvConfigModule,
		BullBoardConfigModule,
		BullModule.forRootAsync({
			imports: [EnvConfigModule],
			inject: [CoreConfig],
			useFactory: (coreConfig: CoreConfig) => ({
				connection: {
					host: coreConfig.redisHost,
					port: coreConfig.redisPort,
					password: coreConfig.redisPassword,
					username: coreConfig.redisUsername,
				},
			}),
		}),
		BullModule.registerQueue(
			{ name: BULL_QUEUES.YADIRECT },
			{ name: BULL_QUEUES.ORDERS },
			{ name: BULL_QUEUES.HIT },
			{ name: BULL_QUEUES.CALLS },
			{ name: BULL_QUEUES.MANGO },
			{ name: BULL_QUEUES.WINTERRA },
			{ name: BULL_QUEUES.Events },
			{ name: BULL_QUEUES.AVITO },
			{ name: BULL_QUEUES.TELEGRAM },
			{ name: BULL_QUEUES.LOYALTY },
			{ name: BULL_QUEUES.ACCOUNT },
			{ name: BULL_QUEUES.OZON },
			{ name: BULL_QUEUES.ONE_S },
			{ name: BULL_QUEUES.ONE_S_OFFERS_PROCESSING },
			{ name: BULL_QUEUES.NOTIFICATIONS },
			{ name: BULL_QUEUES.PRICELIST_UPLOADS },
			{ name: BULL_QUEUES.ORDERS_1C },
			{ name: BULL_QUEUES.BITRIX },
			{ name: BULL_QUEUES.BITRIX_CHAT },
			{ name: BULL_QUEUES.CLIENT_ANALYS },
		),
		BullBoardModule.forRootAsync({
			imports: [EnvConfigModule, BullBoardConfigModule],
			inject: [BullBoardConfig],
			useFactory: (bullBoardConfig: BullBoardConfig) => ({
				route: '/queues',
				adapter: ExpressAdapter,
				middleware: basicAuth({
					challenge: true,
					users: { [bullBoardConfig.bullBoardUser]: bullBoardConfig.bullBoardPassword },
				}),
			}),
		}),
		BullBoardModule.forFeature(
			{
				name: BULL_QUEUES.YADIRECT,
				adapter: BullMQAdapter,
			},

			{
				name: BULL_QUEUES.LOYALTY,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.OZON,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.ORDERS,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.HIT,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.CALLS,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.MANGO,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.WINTERRA,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.Events,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.AVITO,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.TELEGRAM,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.ACCOUNT,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.ONE_S,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.ONE_S_OFFERS_PROCESSING,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.NOTIFICATIONS,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.PRICELIST_UPLOADS,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.ORDERS_1C,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.BITRIX,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.BITRIX_CHAT,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.CLIENT_ANALYS,
				adapter: BullMQAdapter,
			},
		),
	],
	providers: [BullBoardConfig],
})
export class AppModule {}
