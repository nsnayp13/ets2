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
			{ name: BULL_QUEUES.BITRIX },
			{ name: BULL_QUEUES.REALIZATIONS },
			{ name: BULL_QUEUES.BONUS },
			{ name: BULL_QUEUES.ORDER },
			{ name: BULL_QUEUES.HIT },
			{ name: BULL_QUEUES.CALLS },
			{ name: BULL_QUEUES.Events },
			{ name: BULL_QUEUES.AVITO },
			{ name: BULL_QUEUES.OTHER },
			{ name: BULL_QUEUES.TELEGRAM },
			{ name: BULL_QUEUES.TRANSCRIBE },
			{ name: BULL_QUEUES.ACCOUNT },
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
				name: BULL_QUEUES.BITRIX,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.REALIZATIONS,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.BONUS,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.ORDER,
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
				name: BULL_QUEUES.OTHER,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.TELEGRAM,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.TRANSCRIBE,
				adapter: BullMQAdapter,
			},
			{
				name: BULL_QUEUES.ACCOUNT,
				adapter: BullMQAdapter,
			},
		),
	],
})
export class AppModule {}
