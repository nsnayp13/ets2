import {
	Body,
	Controller,
	Post,
	HttpStatus,
	Res,
	Get,
	Query,
	Logger,
	Headers,
	UnauthorizedException,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { EventDto } from './dto/event.dto';
import { OneSKaEventDto } from './dto/one-s-document.dto';
import { EventService } from '../../../event/event.service';
import { EventSwagger } from './swagger/event.swagger';
import { EventSubject } from '../../../event/event-subject.enum';
import { BULL_QUEUES, CALL_JOBS, Bitrix24Config } from '@ets/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@EventSwagger.controller()
@Controller('event')
export class EventController {
	private readonly logger = new Logger(EventController.name);

	constructor(
		private readonly eventService: EventService,
		private readonly bitrix24Config: Bitrix24Config,
		@InjectQueue(BULL_QUEUES.CALLS) private callsQueue: Queue,
		@InjectQueue(BULL_QUEUES.MANGO) private mangoQueue: Queue,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
		@InjectQueue(BULL_QUEUES.Events) private eventQueue: Queue,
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

			// Отправляем событие в очередь MANGO с повторами каждую минуту в течение 10 минут
			await this.mangoQueue.add(CALL_JOBS.MANGO_CALL_EVENT, query, {
				removeOnComplete: { count: 100 },
				removeOnFail: { count: 50 },
				attempts: 10, // 10 попыток
				backoff: { type: 'fixed', delay: 60 * 1000 }, // Каждую минуту
			});

			this.logger.log(`Mango call event sent to MANGO queue: ${query.callId || 'unknown'}`);
			console.log('Mango call event sent to MANGO queue: ', query);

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

	@Post('bitrix')
	@ApiOperation({ summary: 'Webhook handler для событий изменения сделок от Bitrix24' })
	@ApiResponse({ status: 200, description: 'Событие принято' })
	@ApiResponse({ status: 401, description: 'Неверный токен' })
	@ApiHeader({
		name: 'x-bitrix-token',
		description: 'Токен авторизации вебхука',
		required: false,
	})
	async handleBitrixDealWebhook(
		@Body() data: Record<string, unknown>,
		@Headers('x-bitrix-token') token?: string,
		@Query('token') queryToken?: string,
	): Promise<{ success: boolean }> {
		const webhookToken = this.bitrix24Config.webhookToken;
		const receivedToken = token || queryToken;

		// Проверяем токен если он настроен
		if (webhookToken && receivedToken !== webhookToken) {
			this.logger.warn('Invalid Bitrix webhook token received');
			throw new UnauthorizedException('Invalid webhook token');
		}

		try {
			this.logger.log('Received Bitrix deal webhook:', JSON.stringify(data, null, 2));

			// Добавляем в очередь для обработки
			// await this.bitrixQueue.add(
			// 	BITRIX_JOBS.DEAL_WEBHOOK_EVENT,
			// 	{
			// 		receivedAt: new Date().toISOString(),
			// 		payload: data,
			// 	},
			// 	{
			// 		removeOnComplete: { count: 100 },
			// 		removeOnFail: { count: 50 },
			// 	},
			// );

			// this.logger.log('Bitrix deal webhook event sent to queue');

			return { success: true };
		} catch (error) {
			this.logger.error('Error handling Bitrix deal webhook:', error);
			return { success: false };
		}
	}

	@Get('any')
	@ApiOperation({ summary: 'Для тестов' })
	@ApiResponse({ status: 200, description: 'Событие принято' })
	async anyHandler(@Query() query: Record<string, string>) {
		this.eventQueue.add('event', query);
	}
}
