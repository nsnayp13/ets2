import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { WinterraAIConfig } from '@ets/config';
import { CoreConfig } from '@ets/config';
import {
	WinterraAITokenResponse,
	WinterraAICreateTaskRequest,
	WinterraAICreateTaskResponse,
	WinterraAICreateTaskResult,
	WinterraAIGetTaskResponse,
} from './winterra-ai.types';

@Injectable()
export class WinterraAIService {
	private readonly logger = new Logger(WinterraAIService.name);
	private readonly baseUrl = 'https://winterra-ai.ru/api/v1';
	private accessToken: string | null = null;
	private cachedRefreshToken: string | null = null;
	private tokenExpiresAt = 0;

	constructor(
		private readonly httpService: HttpService,
		private readonly winterraAIConfig: WinterraAIConfig,
		private readonly coreConfig: CoreConfig,
	) {}

	/**
	 * Сбрасывает кэшированные токены (используется при ошибке 401)
	 */
	private resetTokens(): void {
		this.logger.warn('Сброс кэшированных токенов WinterraAI из-за ошибки авторизации');
		this.accessToken = null;
		this.cachedRefreshToken = null;
		this.tokenExpiresAt = 0;
	}

	/**
	 * Получает актуальный JWT токен доступа от WinterraAI
	 * Автоматически проверяет истечение и обновляет токен при необходимости
	 * @param forceRefresh - принудительно получить новый токен, игнорируя кэш
	 */
	async getToken(forceRefresh = false): Promise<string> {
		// Если принудительное обновление, сбрасываем токены
		if (forceRefresh) {
			this.resetTokens();
		}

		// Если токен еще не истек, возвращаем его
		if (this.accessToken && Date.now() < this.tokenExpiresAt) {
			this.logger.debug('Используем кэшированный токен WinterraAI');
			return this.accessToken;
		}

		// Токен истек или отсутствует - нужно получить новый
		// Сначала пытаемся обновить через refresh_token, если он есть
		if (this.cachedRefreshToken) {
			try {
				this.logger.debug('Попытка обновить токен через refresh_token');
				const response = await firstValueFrom(
					this.httpService.post<WinterraAITokenResponse>(`${this.baseUrl}/auth/refresh`, {
						refresh_token: this.cachedRefreshToken,
					}),
				);

				const tokenData = response.data.data;
				if (response.data.success && tokenData.access_token) {
					this.accessToken = tokenData.access_token;
					if (tokenData.refresh_token) {
						this.cachedRefreshToken = tokenData.refresh_token;
					}
					// Сохраняем время истечения (минус 5 минут для запаса)
					this.tokenExpiresAt =
						Date.now() + ((tokenData.expires_in || 3600) - 300) * 1000;
					this.logger.log('WinterraAI token обновлен через refresh_token');
					return this.accessToken;
				}
			} catch (error) {
				// Если refresh_token отозван (401), очищаем его
				if (
					error &&
					typeof error === 'object' &&
					'response' in error &&
					(error as { response?: { status?: number } }).response?.status === 401
				) {
					this.logger.warn(
						'Refresh token отозван (401), очищаем кэш и получаем новый токен',
					);
					this.cachedRefreshToken = null;
				} else {
					this.logger.warn(
						'Не удалось обновить токен через refresh_token, получаем новый токен',
						error,
					);
				}
				// Продолжаем получать новый токен
			}
		}

		// Получаем новый токен через api_key/api_secret
		this.logger.log('Получение нового токена WinterraAI');

		if (!this.winterraAIConfig.apiKey || !this.winterraAIConfig.apiSecret) {
			const error = 'WINTERRA_AI_API_KEY или WINTERRA_AI_API_SECRET не установлены';
			this.logger.error(error);
			throw new Error(error);
		}

		try {
			const response = await firstValueFrom(
				this.httpService.post<WinterraAITokenResponse>(`${this.baseUrl}/auth/token`, {
					api_key: this.winterraAIConfig.apiKey,
					api_secret: this.winterraAIConfig.apiSecret,
				}),
			);

			const tokenData = response.data.data;
			if (response.data.success && tokenData.access_token) {
				this.accessToken = tokenData.access_token;
				if (tokenData.refresh_token) {
					this.cachedRefreshToken = tokenData.refresh_token;
				}
				// Сохраняем время истечения (минус 5 минут для запаса)
				this.tokenExpiresAt = Date.now() + ((tokenData.expires_in || 3600) - 300) * 1000;
				this.logger.log('WinterraAI token получен успешно');
				return this.accessToken;
			}

			this.logger.error('Invalid token response:', {
				success: response.data.success,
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
	 * Создает задачу на транскрибацию/анализ звонка
	 */
	async createTask(request: WinterraAICreateTaskRequest): Promise<WinterraAICreateTaskResult> {
		let retryCount = 0;
		const maxRetries = 1; // Повторяем только один раз при 401

		while (retryCount <= maxRetries) {
			try {
				// getToken() автоматически проверит истечение и обновит токен при необходимости
				const token = await this.getToken();

				this.logger.debug(`Отправка запроса на создание задачи WinterraAI:`, {
					url: `${this.baseUrl}/tasks`,
					audio_url: request.audio_url,
					webhook_url: request.webhook_url,
					retryCount,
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

				// API WinterraAI возвращает ответ в поле data
				const taskData = response.data.data;

				if (response.data.success && taskData.task_id) {
					this.logger.log(`Задача WinterraAI создана: ${taskData.task_id}`);
					return {
						success: true,
						task_id: taskData.task_id,
						status: taskData.status || 'created',
						created_at: taskData.created_at || new Date().toISOString(),
						estimated_time_seconds: taskData.estimated_time_seconds,
					} as WinterraAICreateTaskResult;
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

					// Если получили 401 и еще не исчерпали попытки - сбрасываем токены и повторяем
					if (axiosError.response?.status === 401 && retryCount < maxRetries) {
						this.logger.warn(
							`Получена ошибка 401 при создании задачи. Сбрасываем токены и повторяем запрос (попытка ${retryCount + 1}/${maxRetries + 1})`,
						);
						this.resetTokens();
						retryCount++;
						continue; // Повторяем запрос с новым токеном
					}

					this.logger.error('Ошибка создания задачи WinterraAI (HTTP):', {
						status: axiosError.response?.status,
						statusText: axiosError.response?.statusText,
						data: axiosError.response?.data,
						message: axiosError.message,
						retryCount,
					});
				} else if (error instanceof Error) {
					this.logger.error('Ошибка создания задачи WinterraAI:', {
						message: error.message,
						stack: error.stack,
						retryCount,
					});
				} else {
					this.logger.error('Ошибка создания задачи WinterraAI (unknown):', {
						error,
						retryCount,
					});
				}
				throw error;
			}
		}

		// Этот код не должен выполняться, но TypeScript требует возврат
		throw new Error('Failed to create task: max retries exceeded');
	}

	/**
	 * Получает детали задачи
	 */
	async getTask(taskId: string): Promise<WinterraAIGetTaskResponse> {
		let retryCount = 0;
		const maxRetries = 1; // Повторяем только один раз при 401

		while (retryCount <= maxRetries) {
			try {
				// getToken() автоматически проверит истечение и обновит токен при необходимости
				const token = await this.getToken();

				const response = await firstValueFrom(
					this.httpService.get<WinterraAIGetTaskResponse>(
						`${this.baseUrl}/tasks/${taskId}`,
						{
							headers: {
								Authorization: `Bearer ${token}`,
							},
						},
					),
				);

				return response.data;
			} catch (error: unknown) {
				if (error && typeof error === 'object' && 'response' in error) {
					const axiosError = error as {
						response?: { status?: number; statusText?: string; data?: unknown };
						message?: string;
					};

					// Если получили 401 и еще не исчерпали попытки - сбрасываем токены и повторяем
					if (axiosError.response?.status === 401 && retryCount < maxRetries) {
						this.logger.warn(
							`Получена ошибка 401 при получении задачи ${taskId}. Сбрасываем токены и повторяем запрос (попытка ${retryCount + 1}/${maxRetries + 1})`,
						);
						this.resetTokens();
						retryCount++;
						continue; // Повторяем запрос с новым токеном
					}

					this.logger.error(`Ошибка получения задачи WinterraAI ${taskId}:`, {
						status: axiosError.response?.status,
						statusText: axiosError.response?.statusText,
						data: axiosError.response?.data,
						message: axiosError.message,
						retryCount,
					});
				} else {
					this.logger.error(`Ошибка получения задачи WinterraAI ${taskId}:`, {
						error,
						retryCount,
					});
				}
				throw error;
			}
		}

		// Этот код не должен выполняться, но TypeScript требует возврат
		throw new Error(`Failed to get task ${taskId}: max retries exceeded`);
	}

	/**
	 * Формирует полный URL для аудиофайла
	 * @param linkRecord - относительный путь к файлу записи
	 * @param providerId - ID провайдера (3 для Asterisk, 5 для Megafon)
	 */
	buildAudioUrl(linkRecord: string, providerId?: number): string {
		// Используем MEDIA_URL для медиа-файлов (по умолчанию https://siteapi.etsgroup.ru)
		const baseUrl = this.coreConfig.mediaUrl.replace(/\/$/, '');

		let cleanPath = linkRecord.startsWith('/') ? linkRecord : `/${linkRecord}`;

		// Для Asterisk (providerId = 3) преобразуем путь в формат call_records/...
		if (providerId === 3) {
			// Убираем префикс media/ если есть
			cleanPath = cleanPath.replace(/^\/media\//, '/');
			// Преобразуем callrecords в call_records (с подчеркиванием)
			cleanPath = cleanPath.replace(/\/callrecords\//, '/call_records/');
			// Если путь не начинается с call_records/, добавляем префикс
			// (для старых форматов типа 2025/11/24/...)
			if (!cleanPath.startsWith('/call_records/')) {
				// Проверяем, начинается ли путь с года (4 цифры) - это старый формат
				if (/^\/\d{4}\//.test(cleanPath)) {
					cleanPath = `/call_records${cleanPath}`;
				}
			}
		}

		const fullUrl = `${baseUrl}${cleanPath}`;
		this.logger.debug(
			`Building audio URL: ${linkRecord} -> ${fullUrl} (baseUrl: ${baseUrl}, providerId: ${providerId})`,
		);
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
