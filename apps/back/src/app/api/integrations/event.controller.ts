import { Body, Controller, Post, HttpStatus, Res, Get, Query, Logger } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { EventDto } from './dto/event.dto';
import { OneSKaEventDto } from './dto/one-s-document.dto';
import { EventService } from '../../../event/event.service';
import { EventSwagger } from './swagger/event.swagger';
import { EventSubject } from '../../../event/event-subject.enum';
import { BULL_QUEUES } from '@ets/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@EventSwagger.controller()
@Controller('event')
export class EventController {
	private readonly logger = new Logger(EventController.name);

	constructor(
		private readonly eventService: EventService,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
	) {}

	@EventSwagger.catch()
	@Post('catch')
	async catch(@Body() eventDto: EventDto, @Res() res) {
		const result = await this.eventService.processEvent(eventDto);
		res.status(HttpStatus.CREATED).json(result);
	}

	@EventSwagger.megafon()
	@Post('megafon')
	async megafon(@Body() data: any, @Res() res) {
		if (data?.cmd === 'history') {
			const eventDto: EventDto = {
				domain: EventSubject.Call,
				type: 'megafon',
				payload: data,
			};
			return this.eventService.processCallEvent(eventDto);
		} else {
			res.status(HttpStatus.NO_CONTENT).json({ status: 'ignored' });
		}
	}

	@EventSwagger.asterisk()
	@Post('asterisk')
	async asterisk(@Body() data: any) {
		const eventDto: EventDto = {
			domain: EventSubject.Call,
			type: 'asterisk',
			payload: data,
		};
		return this.eventService.processCallEvent(eventDto);
	}

	@Post('ka')
	async ka(@Body() data: OneSKaEventDto, @Res() res) {
		const result = await this.eventService.processOneSKaEvent(data.params.items);
		res.status(HttpStatus.OK).json({
			result: result,
		});
	}

	@Get('call-mango')
	@ApiOperation({ summary: 'Webhook handler для звонков от Mango' })
	@ApiResponse({ status: 200, description: 'Событие принято' })
	async handleMangoCall(@Query() query: Record<string, string>): Promise<{ success: boolean }> {
		try {
			this.logger.log('Received webhook from Mango:', JSON.stringify(query, null, 2));

			// Отправляем событие в очередь для обработки с задержкой 10 минут
			// await this.bitrixQueue.add(BITRIX_JOBS.CREATE_DEAL_FROM_MANGO_CALL, query, {
			// 	removeOnComplete: { count: 100 },
			// 	removeOnFail: { count: 50 },
			// 	attempts: 3,
			// 	backoff: { type: 'exponential', delay: 5000 },
			// 	delay: 10 * 60 * 1000, // 10 минут в миллисекундах
			// });

			this.logger.log(`Mango call webhook sent to queue: ${query.callId || 'unknown'}`);

			return { success: true };
		} catch (error) {
			this.logger.error('Error handling Mango webhook:', error);
			return { success: false };
		}
	}

	@Post('winterra')
	@ApiOperation({ summary: 'Webhook handler для событий от WinterraAI' })
	@ApiResponse({ status: 200, description: 'Событие принято' })
	async handleWinterraWebhook(@Body() data: any): Promise<{ success: boolean }> {
		try {
			this.logger.log('Received webhook from WinterraAI:', JSON.stringify(data, null, 2));

			// Пока просто принимаем и логируем все данные от WinterraAI
			// В дальнейшем можно добавить обработку конкретных событий

			return { success: true };
		} catch (error) {
			this.logger.error('Error handling WinterraAI webhook:', error);
			return { success: false };
		}
	}
}
