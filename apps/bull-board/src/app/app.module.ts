import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BULL_QUEUES, RedisConfig } from '@ets/config';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
const basicAuth = require('express-basic-auth');

@Module({
	imports: [
		BullModule.forRoot({
			connection: {
				...RedisConfig,
			},
		}),
		BullModule.registerQueue(
			{ name: BULL_QUEUES.YADIRECT },
			{ name: BULL_QUEUES.ORDERS },
			{ name: BULL_QUEUES.HIT },
			{ name: BULL_QUEUES.CALLS },
			{ name: BULL_QUEUES.Events },
			{ name: BULL_QUEUES.AVITO },
			{ name: BULL_QUEUES.TELEGRAM },
			{ name: BULL_QUEUES.LOYALTY },
			{ name: BULL_QUEUES.ACCOUNT },
			{ name: BULL_QUEUES.OZON },
			{ name: BULL_QUEUES.ONE_S },
			{ name: BULL_QUEUES.ONE_S_OFFERS_PROCESSING },
			{ name: BULL_QUEUES.NOTIFICATIONS },
		),
		BullBoardModule.forRoot({
			route: '/queues',
			adapter: ExpressAdapter,
			middleware: basicAuth({
				challenge: true,
				users: { sadmin: '45UnEtPw21' },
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
		),
	],
})
export class AppModule {}
