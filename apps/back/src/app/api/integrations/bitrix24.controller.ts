import { Controller, Logger, Get, Query, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BitrixService } from '@ets/service';
import { CoreConfig } from '@ets/config';

@ApiTags('Bitrix24 Integration')
@Controller('integrations/bitrix24')
export class Bitrix24Controller {
	private readonly logger = new Logger(Bitrix24Controller.name);

	constructor(
		private readonly bitrixService: BitrixService,
		private readonly coreConfig: CoreConfig,
	) {}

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
