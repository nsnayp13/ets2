import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { WinterraAIConfig } from '@ets/config';
import { CoreConfig } from '@ets/config';
import {
	WinterraAITokenResponse,
	WinterraAICreateTaskRequest,
	WinterraAICreateTaskResponse,
} from './winterra-ai.types';

@Injectable()
export class WinterraAIService {
	private readonly logger = new Logger(WinterraAIService.name);
	private readonly baseUrl = 'https://winterra-ai.ru/api/v1';
	private accessToken: string | null = null;
	private tokenExpiresAt = 0;

	constructor(
		private readonly httpService: HttpService,
		private readonly winterraAIConfig: WinterraAIConfig,
		private readonly coreConfig: CoreConfig,
	) {}

	/**
	 * Получает JWT токен доступа от WinterraAI
	 */
	async getToken(): Promise<string> {
		// Если токен еще не истек, возвращаем его
		if (this.accessToken && Date.now() < this.tokenExpiresAt) {
			this.logger.debug('Используем кэшированный токен WinterraAI');
			return this.accessToken;
		}

		this.logger.log('Начало получения токена WinterraAI');

		if (!this.winterraAIConfig.apiKey || !this.winterraAIConfig.apiSecret) {
			const error = 'WINTERRA_AI_API_KEY или WINTERRA_AI_API_SECRET не установлены';
			this.logger.error(error);
			throw new Error(error);
		}

		try {
			const requestUrl = `${this.baseUrl}/auth/token`;
			const requestPayload = {
				api_key: this.winterraAIConfig.apiKey,
				api_secret: this.winterraAIConfig.apiSecret,
			};

			this.logger.debug(`Отправка запроса на получение токена WinterraAI:`, {
				url: requestUrl,
				hasApiKey: !!requestPayload.api_key,
				hasApiSecret: !!requestPayload.api_secret,
			});

			const response = await firstValueFrom(
				this.httpService.post<WinterraAITokenResponse>(requestUrl, requestPayload),
			);

			this.logger.debug(`WinterraAI token response:`, {
				status: response.status,
				data: response.data,
			});

			// API WinterraAI возвращает токен в поле data
			const tokenData = response.data.data || response.data;

			if (response.data.success && tokenData.access_token) {
				this.accessToken = tokenData.access_token;
				// Сохраняем время истечения (минус 5 минут для запаса)
				this.tokenExpiresAt = Date.now() + ((tokenData.expires_in || 3600) - 300) * 1000;
				this.logger.log('WinterraAI token получен успешно');
				return this.accessToken;
			}

			this.logger.error('Invalid token response:', {
				success: response.data?.success,
				hasAccessToken: !!tokenData?.access_token,
				fullResponse: response.data,
			});
			throw new Error('Failed to get token: invalid response');
		} catch (error: unknown) {
			if (error && typeof error === 'object' && 'response' in error) {
				const axiosError = error as {
					response?: { status?: number; statusText?: string; data?: unknown };
					message?: string;
				};
				this.logger.error('Ошибка получения токена WinterraAI (HTTP):', {
					status: axiosError.response?.status,
					statusText: axiosError.response?.statusText,
					data: axiosError.response?.data,
					message: axiosError.message,
				});
			} else if (error instanceof Error) {
				this.logger.error('Ошибка получения токена WinterraAI:', {
					message: error.message,
					stack: error.stack,
				});
			} else {
				this.logger.error('Ошибка получения токена WinterraAI (unknown):', error);
			}
			throw error;
		}
	}

	/**
	 * Обновляет access токен используя refresh токен
	 */
	async refreshToken(refreshToken: string): Promise<string> {
		try {
			const response = await firstValueFrom(
				this.httpService.post<WinterraAITokenResponse>(`${this.baseUrl}/auth/refresh`, {
					refresh_token: refreshToken,
				}),
			);

			// API WinterraAI возвращает токен в поле data
			const tokenData = response.data.data || response.data;

			if (response.data.success && tokenData.access_token) {
				this.accessToken = tokenData.access_token;
				this.tokenExpiresAt = Date.now() + ((tokenData.expires_in || 3600) - 300) * 1000;
				this.logger.log('WinterraAI token обновлен успешно');
				return this.accessToken;
			}

			throw new Error('Failed to refresh token: invalid response');
		} catch (error) {
			this.logger.error('Ошибка обновления токена WinterraAI:', error);
			throw error;
		}
	}

	/**
	 * Создает задачу на транскрибацию/анализ звонка
	 */
	async createTask(request: WinterraAICreateTaskRequest): Promise<WinterraAICreateTaskResponse> {
		try {
			const token = await this.getToken();

			this.logger.debug(`Отправка запроса на создание задачи WinterraAI:`, {
				url: `${this.baseUrl}/tasks`,
				request: {
					...request,
					// Не логируем весь токен, только первые символы
					audio_url: request.audio_url,
					webhook_url: request.webhook_url,
				},
			});

			const response = await firstValueFrom(
				this.httpService.post<WinterraAICreateTaskResponse>(
					`${this.baseUrl}/tasks`,
					request,
					{
						headers: {
							Authorization: `Bearer ${token}`,
						},
					},
				),
			);

			this.logger.debug(`WinterraAI create task response:`, {
				status: response.status,
				data: response.data,
			});

			// API WinterraAI может возвращать ответ в поле data
			const taskData = (response.data as any).data || response.data;

			if (response.data.success && taskData.task_id) {
				this.logger.log(`Задача WinterraAI создана: ${taskData.task_id}`);
				// Возвращаем данные с task_id на верхнем уровне для совместимости
				return {
					success: true,
					task_id: taskData.task_id,
					status: taskData.status || 'created',
					created_at: taskData.created_at || new Date().toISOString(),
					estimated_time_seconds: taskData.estimated_time_seconds,
				};
			}

			this.logger.error('Invalid create task response:', {
				success: response.data?.success,
				hasTaskId: !!taskData?.task_id,
				fullResponse: response.data,
			});
			throw new Error('Failed to create task: invalid response');
		} catch (error: unknown) {
			if (error && typeof error === 'object' && 'response' in error) {
				const axiosError = error as {
					response?: { status?: number; statusText?: string; data?: unknown };
					message?: string;
				};
				this.logger.error('Ошибка создания задачи WinterraAI (HTTP):', {
					status: axiosError.response?.status,
					statusText: axiosError.response?.statusText,
					data: axiosError.response?.data,
					message: axiosError.message,
				});
			} else if (error instanceof Error) {
				this.logger.error('Ошибка создания задачи WinterraAI:', {
					message: error.message,
					stack: error.stack,
				});
			} else {
				this.logger.error('Ошибка создания задачи WinterraAI (unknown):', error);
			}
			throw error;
		}
	}

	/**
	 * Получает детали задачи
	 */
	async getTask(taskId: string): Promise<unknown> {
		try {
			const token = await this.getToken();

			const response = await firstValueFrom(
				this.httpService.get(`${this.baseUrl}/tasks/${taskId}`, {
					headers: {
						Authorization: `Bearer ${token}`,
					},
				}),
			);

			return response.data;
		} catch (error) {
			this.logger.error(`Ошибка получения задачи WinterraAI ${taskId}:`, error);
			throw error;
		}
	}

	/**
	 * Формирует полный URL для аудиофайла
	 */
	buildAudioUrl(linkRecord: string): string {
		// Используем MEDIA_URL для медиа-файлов (по умолчанию https://siteapi.etsgroup.ru)
		const baseUrl = this.coreConfig.mediaUrl.replace(/\/$/, '');
		// linkRecord хранится как относительный путь от nas/, но в URL нужно от корня
		const cleanPath = linkRecord.startsWith('/') ? linkRecord : `/${linkRecord}`;
		const fullUrl = `${baseUrl}${cleanPath}`;
		this.logger.debug(`Building audio URL: ${linkRecord} -> ${fullUrl} (baseUrl: ${baseUrl})`);
		return fullUrl;
	}

	/**
	 * Получает URL для webhook от WinterraAI
	 */
	getWebhookUrl(): string {
		const baseUrl = this.coreConfig.appUrl.replace(/\/$/, '');
		const webhookUrl = `${baseUrl}/api/event/winterra`;

		// Проверяем, что URL не localhost (для production)
		if (webhookUrl.includes('localhost') || webhookUrl.includes('127.0.0.1')) {
			this.logger.warn(
				`Webhook URL содержит localhost: ${webhookUrl}. Убедитесь, что APP_URL установлен правильно (https://api.etsgroup.ru)`,
			);
		}

		this.logger.debug(`Webhook URL для WinterraAI: ${webhookUrl} (baseUrl: ${baseUrl})`);
		return webhookUrl;
	}
}
