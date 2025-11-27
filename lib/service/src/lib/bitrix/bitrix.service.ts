import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { EntityManager } from '@mikro-orm/postgresql';
import { Bitrix24TokenEntity } from '../entity/bitrix-token.entyty';
import { Bitrix24Config } from '@ets/config';

export interface Bitrix24User {
	id: string;
	email: string;
}

@Injectable()
export class BitrixService {
	private logger = new Logger(BitrixService.name);
	private readonly url = 'https://etc.bitrix24.ru/rest/17/9qmus889jaxbq7xd/';

	constructor(
		private httpService: HttpService,
		private readonly em: EntityManager,
		private readonly bitrix24Config: Bitrix24Config,
	) {}

	// ========== Старые методы для обратной совместимости ==========

	async contactCreate(fields: any) {
		const url = this.url + 'crm.contact.add';
		return (await firstValueFrom(this.httpService.post(url, { ...fields }))).data;
	}

	async contactFind(fields: any) {
		const url = this.url + 'crm.contact.list';
		return (await firstValueFrom(this.httpService.post(url, { ...fields }))).data;
	}

	/**
	 * Ищет контакт в Битрикс24 по номеру телефона через OAuth API
	 */
	async findContactByPhone(phone: string): Promise<{ id: string } | null> {
		try {
			const result = await this.restCall<any[]>('crm.contact.list', {
				filter: {
					PHONE: phone,
				},
				select: ['ID'],
			});

			if (result && result.length > 0) {
				return { id: result[0].ID };
			}

			return null;
		} catch (error) {
			this.logger.error(`Ошибка поиска контакта по телефону ${phone} в Битрикс24:`, error);
			return null;
		}
	}

	/**
	 * Создает контакт в Битрикс24 через OAuth API
	 */
	async createContact(fields: any): Promise<{ result: number }> {
		try {
			const params = fields.fields ? fields : { fields };
			const result = await this.restCall<number>('crm.contact.add', params);
			return { result };
		} catch (error) {
			this.logger.error('Ошибка создания контакта в Битрикс24:', error);
			throw error;
		}
	}

	/**
	 * Обновляет контакт в Битрикс24 через OAuth API
	 */
	async updateContact(contactId: string, fields: any): Promise<{ result: boolean }> {
		try {
			const params = {
				id: contactId,
				...(fields.fields ? fields : { fields }),
			};
			const result = await this.restCall<boolean>('crm.contact.update', params);
			return { result };
		} catch (error) {
			this.logger.error(`Ошибка обновления контакта ${contactId} в Битрикс24:`, error);
			throw error;
		}
	}

	/**
	 * Добавляет комментарий в timeline контакта/сделки с прикрепленным файлом
	 * Файл будет виден в карточке в разделе "История"
	 */
	async addTimelineComment(
		entityType: 'contact' | 'deal',
		entityId: string,
		comment: string,
		fileId: number,
	): Promise<{ result: boolean }> {
		try {
			this.logger.log(
				`Adding timeline comment to ${entityType} ${entityId} with file ${fileId}: ${comment}`,
			);
			const params = {
				fields: {
					ENTITY_ID: entityId,
					ENTITY_TYPE_ID: entityType === 'contact' ? 3 : 2, // 3 = contact, 2 = deal
					COMMENT: comment,
					FILES: [fileId],
				},
			};
			this.logger.debug(`Timeline comment params: ${JSON.stringify(params, null, 2)}`);
			const result = await this.restCall<boolean>(`crm.timeline.comment.add`, params);
			this.logger.log(`Timeline comment added successfully to ${entityType} ${entityId}`);
			return { result };
		} catch (error) {
			this.logger.error(
				`Ошибка добавления комментария в timeline для ${entityType} ${entityId}:`,
				error,
			);
			throw error;
		}
	}

	/**
	 * Загружает файл в Битрикс24 и возвращает ID файла
	 */
	async uploadFile(fileBuffer: Buffer, fileName: string): Promise<{ id: number } | null> {
		try {
			this.logger.log(
				`Starting file upload to Bitrix24: ${fileName}, size: ${fileBuffer.length} bytes`,
			);
			const token = await this.getValidAccessToken();
			const domain = (this.bitrix24Config.domain || '').replace(/\/$/, '');

			// В Node.js FormData принимает Buffer напрямую
			const formData = new FormData();
			// Преобразуем Buffer в Blob для совместимости
			const blob = new Blob([new Uint8Array(fileBuffer)], { type: 'audio/mpeg' });
			formData.append('file', blob, fileName);

			// Загружаем файл через disk.file.uploadfile
			const url = `${domain}/rest/disk.file.uploadfile.json?auth=${encodeURIComponent(token)}`;
			this.logger.debug(`Uploading file to: ${url}`);

			const response = await fetch(url, {
				method: 'POST',
				body: formData,
			});

			const data = await response.json();
			this.logger.debug(`File upload response: ${JSON.stringify(data, null, 2)}`);

			const shouldRetry = await this.handleBitrixError(data);
			if (shouldRetry) {
				this.logger.log(`Retrying file upload after token refresh: ${fileName}`);
				return this.uploadFile(fileBuffer, fileName);
			}

			if (data.result && data.result.ID) {
				this.logger.log(
					`File uploaded successfully: ${fileName}, fileId: ${data.result.ID}`,
				);
				return { id: Number(data.result.ID) };
			}

			this.logger.warn(`File upload returned unexpected result: ${JSON.stringify(data)}`);
			return null;
		} catch (error) {
			this.logger.error(`Ошибка загрузки файла ${fileName} в Битрикс24:`, error);
			return null;
		}
	}

	/**
	 * Создает лид в Битрикс24 через OAuth API
	 * @param fields - Поля лида (должны быть обернуты в { fields: {...} })
	 */
	async createLead(fields: any): Promise<{ result: number }> {
		try {
			// Если fields уже обернуты в { fields: {...} }, используем их напрямую
			// Если нет, оборачиваем
			const params = fields.fields ? fields : { fields };

			const result = await this.restCall<number>('crm.lead.add', params);

			return { result };
		} catch (error) {
			this.logger.error('Ошибка создания лида в Битрикс24:', error);
			throw error;
		}
	}

	/**
	 * Создает сделку в Битрикс24 через OAuth API
	 * @param fields - Поля сделки (должны быть обернуты в { fields: {...} })
	 */
	async createDeal(fields: any): Promise<{ result: number }> {
		try {
			// Если fields уже обернуты в { fields: {...} }, используем их напрямую
			// Если нет, оборачиваем
			const params = fields.fields ? fields : { fields };

			const result = await this.restCall<number>('crm.deal.add', params);

			return { result };
		} catch (error) {
			this.logger.error('Ошибка создания сделки в Битрикс24:', error);
			throw error;
		}
	}

	// ========== Новые методы для OAuth и синхронизации пользователей ==========

	private buildMethodUrl(method: string, token: string): string {
		const domain = (this.bitrix24Config.domain || '').replace(/\/$/, '');
		return `${domain}/rest/${method}.json?auth=${encodeURIComponent(token)}`;
	}

	/**
	 * Получает актуальный access token с автоматическим обновлением
	 */
	private async getValidAccessToken(): Promise<string> {
		const tokens = (await this.em.findOne(Bitrix24TokenEntity, {
			id: 1,
		})) as Bitrix24TokenEntity | null;

		if (!tokens) {
			throw new Error('No Bitrix24 tokens found. Please complete OAuth flow.');
		}

		// Если токен истекает через менее чем 5 минут, обновляем заранее
		if (tokens.expiresAt < new Date(Date.now() + 5 * 60 * 1000)) {
			this.logger.log('Access token expires soon, refreshing...');
			const newTokens = await this.refreshAccessToken(tokens.refreshToken);
			await this.saveTokensToDatabase(newTokens);
			return newTokens.access_token;
		}

		return tokens.accessToken;
	}

	/**
	 * Сохраняет токены в базе данных
	 */
	private async saveTokensToDatabase(tokens: {
		access_token: string;
		refresh_token: string;
		expires_in?: number;
	}): Promise<void> {
		const tokenEntity =
			(await this.em.findOne(Bitrix24TokenEntity, { id: 1 })) || new Bitrix24TokenEntity();

		tokenEntity.accessToken = tokens.access_token;
		tokenEntity.refreshToken = tokens.refresh_token;
		tokenEntity.expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000);
		tokenEntity.domain = this.bitrix24Config.domain;

		await this.em.persistAndFlush(tokenEntity);

		this.logger.log('Bitrix24 tokens saved to database');
	}

	/**
	 * Форсированное обновление токена
	 */
	private async forceRefreshToken(): Promise<void> {
		const tokens = (await this.em.findOne(Bitrix24TokenEntity, {
			id: 1,
		})) as Bitrix24TokenEntity | null;
		if (!tokens?.refreshToken) {
			throw new Error('No refresh token available');
		}

		const newTokens = await this.refreshAccessToken(tokens.refreshToken);
		await this.saveTokensToDatabase(newTokens);
	}

	private async restCall<T>(method: string, params?: Record<string, unknown>): Promise<T> {
		// Получаем актуальный токен (с автообновлением если нужно)
		const token = await this.getValidAccessToken();
		const url = this.buildMethodUrl(method, token);

		try {
			const response = await fetch(url, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(params ?? {}),
			});

			const data = await response.json();

			// Проверка на ошибки Bitrix24 API
			const shouldRetry = await this.handleBitrixError(data);
			if (shouldRetry) {
				return this.restCall<T>(method, params);
			}

			return 'result' in data ? (data.result as T) : (data as T);
		} catch (error) {
			this.logger.error(`Bitrix24 REST error for method ${method}:`, error);
			throw error;
		}
	}

	/**
	 * Получает пользователя по ID из Битрикс24
	 */
	async getUserById(userId: string): Promise<Bitrix24User | null> {
		try {
			const result = await this.restCall<any[]>('user.get', {
				filter: { ID: userId },
				select: ['ID', 'EMAIL'],
			});

			if (result && result.length > 0) {
				const user = result[0];
				return {
					id: user.ID,
					email: user.EMAIL || '',
				};
			}

			return null;
		} catch (error) {
			this.logger.error(`Ошибка получения пользователя ${userId} из Битрикс24:`, error);
			return null;
		}
	}

	/**
	 * Получает пользователя по email из Битрикс24
	 */
	async getUserByEmail(email: string): Promise<Bitrix24User | null> {
		try {
			const result = await this.restCall<any[]>('user.get', {
				filter: { EMAIL: email },
				select: ['ID', 'EMAIL'],
			});

			if (result && result.length > 0) {
				const user = result[0];
				return {
					id: user.ID,
					email: user.EMAIL || '',
				};
			}

			return null;
		} catch (error) {
			this.logger.error(
				`Ошибка получения пользователя по email ${email} из Битрикс24:`,
				error,
			);
			return null;
		}
	}

	/**
	 * Проверяет подключение к Битрикс24
	 */
	async testConnection(): Promise<boolean> {
		try {
			await this.restCall('user.current');
			this.logger.log('Подключение к Битрикс24 успешно');
			return true;
		} catch (error) {
			this.logger.error('Ошибка подключения к Битрикс24:', error);
			return false;
		}
	}

	/**
	 * Получает URL для OAuth авторизации
	 */
	getOAuthUrl(redirectUri: string): string {
		const domain = this.bitrix24Config.domain.replace(/\/$/, '');
		const clientId = this.bitrix24Config.clientId;

		const params = new URLSearchParams({
			response_type: 'code',
			client_id: clientId,
			redirect_uri: redirectUri,
		});

		return `${domain}/oauth/authorize/?${params.toString()}`;
	}

	/**
	 * Обменивает код авторизации на токен доступа
	 */
	async exchangeCodeForToken(
		code: string,
		redirectUri: string,
	): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
		const domain = this.bitrix24Config.domain.replace(/\/$/, '');
		const url = `${domain}/oauth/token/`;

		const params = new URLSearchParams({
			grant_type: 'authorization_code',
			client_id: this.bitrix24Config.clientId,
			client_secret: this.bitrix24Config.clientSecret,
			redirect_uri: redirectUri,
			code: code,
		});

		try {
			const response = await fetch(url, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/x-www-form-urlencoded',
				},
				body: params.toString(),
			});

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`);
			}

			const data = await response.json();
			await this.saveTokensToDatabase(data);

			return data;
		} catch (error) {
			this.logger.error('Ошибка обмена кода на токен:', error);
			throw error;
		}
	}

	/**
	 * Обновляет токен доступа через refresh token
	 */
	async refreshAccessToken(
		refreshToken: string,
	): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
		const domain = this.bitrix24Config.domain.replace(/\/$/, '');
		const url = `${domain}/oauth/token/`;

		const params = new URLSearchParams({
			grant_type: 'refresh_token',
			client_id: this.bitrix24Config.clientId,
			client_secret: this.bitrix24Config.clientSecret,
			refresh_token: refreshToken,
		});

		try {
			const response = await fetch(url, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/x-www-form-urlencoded',
				},
				body: params.toString(),
			});

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`);
			}

			const data = await response.json();
			await this.saveTokensToDatabase(data);

			return data;
		} catch (error) {
			this.logger.error('Ошибка обновления токена:', error);
			throw error;
		}
	}

	/**
	 * Обрабатывает ошибки Bitrix24 API
	 * @returns true если нужно повторить запрос после обновления токена
	 */
	private async handleBitrixError(data: {
		error?: string;
		error_description?: string;
	}): Promise<boolean> {
		if (!data.error) {
			return false;
		}

		if (data.error === 'expired_token' || data.error === 'invalid_token') {
			this.logger.warn('Token expired, forcing refresh...');
			await this.forceRefreshToken();
			return true;
		}

		if (data.error === 'QUERY_LIMIT_EXCEEDED') {
			this.logger.warn('Bitrix24 rate limit exceeded, will retry later...');
			throw new Error('QUERY_LIMIT_EXCEEDED');
		}

		throw new Error(`Bitrix24 API error: ${data.error} - ${data.error_description || ''}`);
	}
}
