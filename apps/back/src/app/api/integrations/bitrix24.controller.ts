import { Controller, Logger, Get, Query, Post, Body, Res } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BitrixService } from '@ets/service';
import { CoreConfig, BULL_QUEUES, BITRIX_JOBS, BITRIX_CHAT_JOBS, Bitrix24Config } from '@ets/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@ApiTags('Bitrix24 Integration')
@Controller('integrations/bitrix24')
export class Bitrix24Controller {
	private readonly logger = new Logger(Bitrix24Controller.name);
	private get isRefundIntegrationEnabled(): boolean {
		return this.bitrix24Config.refundIntegrationEnabled;
	}

	constructor(
		private readonly bitrixService: BitrixService,
		private readonly coreConfig: CoreConfig,
		private readonly bitrix24Config: Bitrix24Config,
		@InjectQueue(BULL_QUEUES.BITRIX) private bitrixQueue: Queue,
		@InjectQueue(BULL_QUEUES.BITRIX_CHAT) private bitrixChatQueue: Queue,
	) {}

	@Post('webhook')
	@ApiOperation({ summary: 'Webhook handler для событий от Bitrix24' })
	@ApiResponse({ status: 200, description: 'Событие принято' })
	async handleWebhook(@Body() body: any): Promise<{ success: boolean }> {
		try {
			this.logger.log('Received webhook from Bitrix24:', JSON.stringify(body, null, 2));

			const event = (body.event || '').toUpperCase();

			// Пока отключено: dealId и сумма проставляются при создании чата (createDealAndChat).
			// if (event === 'ONCRMDEALUPDATE') {
			// 	await this.bitrixChatQueue.add(
			// 		BITRIX_CHAT_JOBS.REFUND_DEAL_STAGE_CHANGED,
			// 		body,
			// 		{ removeOnComplete: { count: 100 }, removeOnFail: { count: 50 } },
			// 	);
			// 	this.logger.log(`Deal update event sent to BITRIX_CHAT queue`);
			// }

			await this.bitrixQueue.add(BITRIX_JOBS.WEBHOOK_EVENT, body, {
				removeOnComplete: { count: 100 },
				removeOnFail: { count: 50 },
			});

			this.logger.log(`Webhook event sent to queue: ${body.event || 'unknown'}`);

			return { success: true };
		} catch (error) {
			this.logger.error('Error handling webhook:', error);
			return { success: false };
		}
	}

	@Post('webhook/openline')
	@ApiOperation({ summary: 'Webhook для входящих сообщений Open Lines (imconnector)' })
	@ApiResponse({ status: 200, description: 'Сообщение принято' })
	async handleOpenLineWebhook(@Body() body: any): Promise<{ success: boolean }> {
		if (!this.isRefundIntegrationEnabled) {
			return { success: true };
		}
		try {
			// Сырой payload от Bitrix (Open Lines / imconnector) — для отладки в консоли процесса back
			console.log('[Bitrix24] POST webhook/openline body:', JSON.stringify(body, null, 2));

			const event = (body.event || '').toUpperCase();

			if (
				event === 'ONIMCONNECTORMESSAGEADD' &&
				body.data?.CONNECTOR === this.bitrix24Config.refundConnectorId
			) {
				await this.bitrixChatQueue.add(
					BITRIX_CHAT_JOBS.INCOMING_MESSAGE_FROM_BITRIX,
					{
						connector: body.data.CONNECTOR,
						line: body.data.LINE,
						messages: body.data.MESSAGES || [],
					},
					{ removeOnComplete: { count: 200 }, removeOnFail: { count: 100 } },
				);
				this.logger.log('Open Line incoming message sent to BITRIX_CHAT queue');
			}

			return { success: true };
		} catch (error) {
			this.logger.error('Error handling open line webhook:', error);
			return { success: false };
		}
	}

	@Get('connector/handler')
	@Post('connector/handler')
	@ApiOperation({ summary: 'Placement handler для коннектора Open Lines (iframe Битрикс)' })
	async connectorHandler(@Res() res: Response): Promise<void> {
		res.setHeader('Content-Type', 'text/html');
		res.send('<html><body><p>ETS — Возврат товаров. Коннектор активен.</p></body></html>');
	}

	@Get('test-connection')
	@ApiOperation({ summary: 'Тестирование подключения к Битрикс24' })
	@ApiResponse({ status: 200, description: 'Результат тестирования подключения' })
	async testConnection(): Promise<{ success: boolean; message: string }> {
		try {
			const isConnected = await this.bitrixService.testConnection();

			if (isConnected) {
				return { success: true, message: 'Подключение к Битрикс24 успешно' };
			} else {
				return { success: false, message: 'Ошибка подключения к Битрикс24' };
			}
		} catch (error) {
			this.logger.error('Ошибка тестирования подключения к Битрикс24:', error);
			return { success: false, message: 'Ошибка тестирования подключения' };
		}
	}

	@Get('oauth/authorize')
	@ApiOperation({ summary: 'Получение URL для OAuth авторизации' })
	@ApiResponse({ status: 200, description: 'URL для авторизации' })
	async getOAuthUrl(@Query('redirect_uri') redirectUri?: string): Promise<{ authUrl: string }> {
		const appUrl = this.coreConfig.appUrl;
		const defaultRedirectUri =
			redirectUri || `${appUrl}/api/integrations/bitrix24/oauth/callback`;
		const authUrl = this.bitrixService.getOAuthUrl(defaultRedirectUri);

		return { authUrl };
	}

	@Get('oauth/callback')
	@ApiOperation({ summary: 'OAuth callback для получения токена' })
	@ApiResponse({ status: 200, description: 'Токен получен' })
	async oauthCallback(
		@Query('code') code: string,
	): Promise<{ success: boolean; message: string; tokens?: any }> {
		try {
			if (!code) {
				return { success: false, message: 'Код авторизации не получен' };
			}

			const appUrl = this.coreConfig.appUrl;
			const redirectUri = `${appUrl}/api/integrations/bitrix24/oauth/callback`;
			const tokens = await this.bitrixService.exchangeCodeForToken(code, redirectUri);

			this.logger.log('OAuth токены успешно получены');
			return {
				success: true,
				message: 'Авторизация успешна',
				tokens,
			};
		} catch (error) {
			this.logger.error('Ошибка OAuth callback:', error);
			return { success: false, message: 'Ошибка авторизации' };
		}
	}

	@Get('events')
	@ApiOperation({ summary: 'Список подписок на события Bitrix24 (event.get)' })
	@ApiResponse({ status: 200, description: 'Массив { event, handler }' })
	async getEvents(): Promise<{ success: boolean; events: Array<{ event: string; handler: string }> }> {
		try {
			const events = await this.bitrixService.getEventHandlers();
			return {
				success: true,
				events: events.map((e) => ({ event: e.event, handler: e.handler })),
			};
		} catch (error) {
			this.logger.error('Error getting Bitrix events:', error);
			return { success: false, events: [] };
		}
	}

	@Post('events/unbind')
	@ApiOperation({ summary: 'Удалить подписку на событие (event.unbind)' })
	@ApiResponse({ status: 200, description: 'Подписка снята' })
	async unbindEvent(
		@Body('event') event: string,
		@Body('handler') handler?: string,
	): Promise<{ success: boolean; message: string }> {
		try {
			const appUrl = this.coreConfig.appUrl.replace(/\/+$/, '');
			const handlerUrl =
				handler ??
				(event?.toUpperCase() === 'ONCRMDEALUPDATE'
					? `${appUrl}/api/integrations/bitrix24/webhook`
					 : undefined);
			if (!event || !handlerUrl) {
				return {
					success: false,
					message: 'Укажите event и при необходимости handler (для ONCRMDEALUPDATE подставится наш webhook)',
				};
			}
			await this.bitrixService.unbindEvent(event.trim(), handlerUrl);
			this.logger.log(`Unbound event: ${event}, handler: ${handlerUrl}`);
			return { success: true, message: `Подписка ${event} снята` };
		} catch (error) {
			const msg = error instanceof Error ? error.message : String(error);
			this.logger.error('Error unbinding Bitrix event:', error);
			return { success: false, message: msg };
		}
	}

	@Post('setup-refund-connector')
	@ApiOperation({ summary: 'Одноразовая регистрация коннектора Open Lines и подписки на события' })
	@ApiResponse({ status: 200, description: 'Результат регистрации' })
	async setupRefundConnector(): Promise<{ success: boolean; message: string; results?: any }> {
		if (!this.isRefundIntegrationEnabled) {
			return {
				success: false,
				message:
					'Интеграция Bitrix24 по возвратам отключена (BITRIX24_REFUND_INTEGRATION_ENABLED=false)',
			};
		}
		try {
			const appUrl = this.coreConfig.appUrl.replace(/\/+$/, '');
			const connectorId = this.bitrix24Config.refundConnectorId;

			const registerResult = await this.bitrixService.registerConnector({
				id: connectorId,
				name: 'ETS — Возврат товаров',
				icon: {
					DATA_IMAGE: 'data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20fill%3D%22white%22%20d%3D%22M19%207h-3V6a4%204%200%2000-8%200v1H5a1%201%200%2000-1%201v11a3%203%200%20003%203h10a3%203%200%20003-3V8a1%201%200%2000-1-1zm-9-1a2%202%200%20014%200v1h-4V6z%22/%3E%3C/svg%3E',
					COLOR: '#4CAF50',
					SIZE: '100%',
					POSITION: 'center',
				},
				placementHandler: `${appUrl}/api/integrations/bitrix24/connector/handler`,
			});

			const bindMessageResult = await this.bitrixService.bindEvent(
				'OnImConnectorMessageAdd',
				`${appUrl}/api/integrations/bitrix24/webhook/openline`,
			);

			const bindDealResult = await this.bitrixService.bindEvent(
				'ONCRMDEALUPDATE',
				`${appUrl}/api/integrations/bitrix24/webhook`,
			);

			const lineId = this.bitrix24Config.refundOpenLineId;
			let activateResult: any = null;
			if (lineId) {
				activateResult = await this.bitrixService.restCall('imconnector.activate', {
					CONNECTOR: connectorId,
					LINE: lineId,
					ACTIVE: 1,
				});
			}

			this.logger.log('Refund connector setup completed');
			return {
				success: true,
				message: lineId
					? `Коннектор зарегистрирован и активирован на линии ${lineId}.`
					: 'Коннектор зарегистрирован. Укажите BITRIX_REFUND_OPEN_LINE_ID в .env и вызовите повторно для активации.',
				results: { registerResult, bindMessageResult, bindDealResult, activateResult },
			};
		} catch (error) {
			this.logger.error('Error setting up refund connector:', error);
			return { success: false, message: `Ошибка регистрации: ${error}` };
		}
	}

	@Post('oauth/refresh')
	@ApiOperation({ summary: 'Обновление токена доступа' })
	@ApiResponse({ status: 200, description: 'Токен обновлен' })
	async refreshToken(
		@Body('refresh_token') refreshToken: string,
	): Promise<{ success: boolean; message: string; tokens?: any }> {
		try {
			if (!refreshToken) {
				return { success: false, message: 'Refresh token не предоставлен' };
			}

			const tokens = await this.bitrixService.refreshAccessToken(refreshToken);

			this.logger.log('Токен успешно обновлен');
			return {
				success: true,
				message: 'Токен обновлен',
				tokens,
			};
		} catch (error) {
			this.logger.error('Ошибка обновления токена:', error);
			return { success: false, message: 'Ошибка обновления токена' };
		}
	}
}
