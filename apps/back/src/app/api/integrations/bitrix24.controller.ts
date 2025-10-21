import { Controller, Post, Body, Logger, HttpCode, HttpStatus, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Bitrix24Service, Bitrix24WebhookEvent } from '../../services/bitrix24.service';

@ApiTags('Bitrix24 Integration')
@Controller('api/integrations/bitrix24')
export class Bitrix24Controller {
	private readonly logger = new Logger(Bitrix24Controller.name);

	constructor(private readonly bitrix24Service: Bitrix24Service) {}

	@Post('webhook')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Webhook для получения событий от Битрикс24' })
	@ApiResponse({ status: 200, description: 'Событие успешно обработано' })
	async handleWebhook(
		@Body() event: Bitrix24WebhookEvent,
	): Promise<{ success: boolean; message: string }> {
		try {
			this.logger.log(
				`Получено событие от Битрикс24: ${event.event}`,
				JSON.stringify(event.data),
			);

			// Обрабатываем только события пользователей
			if (event.event === 'OnUserAdd' || event.event === 'OnUserUpdate') {
				await this.bitrix24Service.handleUserEvent(event);
			} else {
				this.logger.log(`Событие ${event.event} не обрабатывается`);
				return { success: true, message: 'Событие не требует обработки' };
			}

			return { success: true, message: 'Событие успешно обработано' };
		} catch (error) {
			this.logger.error('Ошибка обработки webhook от Битрикс24:', error);
			return { success: false, message: 'Ошибка обработки события' };
		}
	}

	@Get('test-connection')
	@ApiOperation({ summary: 'Тестирование подключения к Битрикс24' })
	@ApiResponse({ status: 200, description: 'Результат тестирования подключения' })
	async testConnection(): Promise<{ success: boolean; message: string }> {
		try {
			const isConnected = await this.bitrix24Service.testConnection();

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
}
