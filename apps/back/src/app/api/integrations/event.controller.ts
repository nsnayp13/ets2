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
import { ClientService, BitrixService } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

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
		private readonly clientService: ClientService,
		private readonly bitrixService: BitrixService,
		private readonly em: EntityManager,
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

	@Post('request-mango')
	@ApiOperation({ summary: 'Webhook handler для request-событий от Mango' })
	@ApiResponse({ status: 200, description: 'Событие принято' })
	async handleMangoRequest(
		@Body() body: Record<string, unknown>,
		@Query() query: Record<string, string>,
	): Promise<{ success: boolean }> {
		try {
			// Всё, что пришло (query + body), уходит в задачу MANGO_REQUEST_EVENT
			const payload = { ...query, ...(body || {}) };
			this.logger.log('Received request from Mango:', JSON.stringify(payload, null, 2));

			await this.mangoQueue.add(CALL_JOBS.MANGO_REQUEST_EVENT, payload, {
				removeOnComplete: { count: 100 },
				removeOnFail: { count: 50 },
				attempts: 10,
				backoff: { type: 'fixed', delay: 60 * 1000 },
			});

			this.logger.log('Mango request event sent to MANGO queue');
			return { success: true };
		} catch (error) {
			this.logger.error('Error handling Mango request webhook:', error);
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
		try {
			// Обработка события bitrixDeal14HasClientLink
			if (query.type === 'bitrixDeal14HasClientLink') {
				const dealId = query.id;
				const customerId = query.customerId;
				const companyId = query.companyId;

				if (!dealId) {
					this.logger.warn('bitrixDeal14HasClientLink: отсутствует id сделки');
					return { success: false, message: 'Отсутствует id сделки' };
				}

				let client = null;

				// Ищем клиента по customerId (ID аккаунта) или companyId (ID компании)
				if (customerId) {
					try {
						const accountId = parseInt(customerId, 10);
						if (!isNaN(accountId)) {
							// Ищем клиента через accountId
							const clients = await this.clientService.getRepo().filter({
								accountIds: [accountId],
							});
							if (clients.length > 0) {
								client = clients[0];
								// Популируем связь company
								await this.em.populate(client, ['company']);
							}
						}
					} catch (error) {
						this.logger.warn(
							`Клиент для аккаунта ${customerId} не найден:`,
							error.message,
						);
					}
				} else if (companyId) {
					try {
						const companyIdNum = parseInt(companyId, 10);
						if (!isNaN(companyIdNum)) {
							// Находим первого клиента для компании
							const clients = await this.clientService.getRepo().filter({
								companyIds: [companyIdNum],
							});
							if (clients.length > 0) {
								client = clients[0];
								// Популируем связь company
								await this.em.populate(client, ['company']);
							}
						}
					} catch (error) {
						this.logger.warn(
							`Клиенты для компании ${companyId} не найдены:`,
							error.message,
						);
					}
				}

				if (!client) {
					this.logger.warn(
						`bitrixDeal14HasClientLink: клиент не найден (customerId: ${customerId}, companyId: ${companyId})`,
					);
					return { success: false, message: 'Клиент не найден' };
				}

				// Получаем название компании
				const companyName = client.company?.name;

				if (!companyName) {
					this.logger.warn(
						`bitrixDeal14HasClientLink: у компании ${client.company?.id} отсутствует название`,
					);
					return { success: false, message: 'У компании отсутствует название' };
				}

				// Обновляем сделку в Битриксе
				await this.bitrixService.updateDeal(dealId, {
					fields: {
						TITLE: companyName,
					},
				});

				this.logger.log(
					`bitrixDeal14HasClientLink: сделка ${dealId} обновлена с названием "${companyName}"`,
				);

				return { success: true, message: 'Сделка обновлена', dealId, companyName };
			}

			// Для других типов событий отправляем в очередь
			this.eventQueue.add('event', query);
			return { success: true };
		} catch (error) {
			this.logger.error('Ошибка обработки события:', error);
			return { success: false, message: error.message };
		}
	}
}
