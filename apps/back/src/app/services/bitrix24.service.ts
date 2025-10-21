import { Injectable, Logger } from '@nestjs/common';
import { Bitrix24Config } from '@ets/config';
import { UserEntity, UserService, UserUpdateType, UserCreateType } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import axios, { AxiosInstance } from 'axios';

export interface Bitrix24User {
	id: string;
	email: string;
	name: string;
	lastName: string;
	secondName: string;
	active: boolean;
	phone: string;
}

export interface Bitrix24WebhookEvent {
	event: string;
	data: {
		FIELDS: Record<string, any>;
		ID: string;
	};
}

@Injectable()
export class Bitrix24Service {
	private readonly logger = new Logger(Bitrix24Service.name);
	private readonly http: AxiosInstance;

	constructor(
		private readonly bitrix24Config: Bitrix24Config,
		private readonly userService: UserService,
		private readonly em: EntityManager,
	) {
		this.http = axios.create({ timeout: 10000 });
	}

	private buildMethodUrl(method: string): string {
		const webhookBase = this.bitrix24Config.webhookUrl?.trim();
		if (webhookBase) {
			const base = webhookBase.endsWith('/') ? webhookBase : webhookBase + '/';
			return `${base}${method}.json`;
		}

		const domain = (this.bitrix24Config.domain || '').replace(/\/$/, '');
		const token = this.bitrix24Config.accessToken || '';
		return `${domain}/rest/${method}.json?auth=${encodeURIComponent(token)}`;
	}

	private async restCall<T>(method: string, params?: Record<string, unknown>): Promise<T> {
		const url = this.buildMethodUrl(method);
		try {
			const { data } = await this.http.post(url, params ?? {});
			if (data && typeof data === 'object' && 'result' in data) {
				return data.result as T;
			}
			return data as T;
		} catch (error) {
			this.logger.error(`Bitrix24 REST error for method ${method}`, error as any);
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
			});

			if (result && result.length > 0) {
				const user = result[0];
				return {
					id: user.ID,
					email: user.EMAIL || '',
					name: user.NAME || '',
					lastName: user.LAST_NAME || '',
					secondName: user.SECOND_NAME || '',
					active: user.ACTIVE === 'Y',
					phone: user.PERSONAL_PHONE || '',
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
			});

			if (result && result.length > 0) {
				const user = result[0];
				return {
					id: user.ID,
					email: user.EMAIL || '',
					name: user.NAME || '',
					lastName: user.LAST_NAME || '',
					secondName: user.SECOND_NAME || '',
					active: user.ACTIVE === 'Y',
					phone: user.PERSONAL_PHONE || '',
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
	 * Обновляет пользователя в Битрикс24
	 */
	async updateUser(userId: string, userData: Partial<Bitrix24User>): Promise<boolean> {
		try {
			const updateData: Record<string, any> = {};

			if (userData.email !== undefined) updateData.EMAIL = userData.email;
			if (userData.name !== undefined) updateData.NAME = userData.name;
			if (userData.lastName !== undefined) updateData.LAST_NAME = userData.lastName;
			if (userData.secondName !== undefined) updateData.SECOND_NAME = userData.secondName;
			if (userData.active !== undefined) updateData.ACTIVE = userData.active ? 'Y' : 'N';
			if (userData.phone !== undefined) updateData.PERSONAL_PHONE = userData.phone;

			await this.restCall('user.update', {
				ID: userId,
				fields: updateData,
			});

			this.logger.log(`Пользователь ${userId} успешно обновлен в Битрикс24`);
			return true;
		} catch (error) {
			this.logger.error(`Ошибка обновления пользователя ${userId} в Битрикс24:`, error);
			return false;
		}
	}

	/**
	 * Создает пользователя в Битрикс24
	 */
	async createUser(userData: Omit<Bitrix24User, 'id'>): Promise<string | null> {
		try {
			const createData = {
				EMAIL: userData.email,
				NAME: userData.name,
				LAST_NAME: userData.lastName,
				SECOND_NAME: userData.secondName,
				ACTIVE: userData.active ? 'Y' : 'N',
				PERSONAL_PHONE: userData.phone,
			};

			const result = await this.restCall<any>('user.add', {
				fields: createData,
			});

			if (result && result.ID) {
				this.logger.log(`Пользователь успешно создан в Битрикс24 с ID: ${result.ID}`);
				return result.ID;
			}

			return null;
		} catch (error) {
			this.logger.error('Ошибка создания пользователя в Битрикс24:', error);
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
	 * Обрабатывает событие пользователя от Битрикс24
	 */
	async handleUserEvent(event: Bitrix24WebhookEvent): Promise<void> {
		const userId = event.data.ID;

		// Получаем полную информацию о пользователе из Битрикс24
		const bitrixUser = await this.getUserById(userId);
		if (!bitrixUser) {
			this.logger.warn(`Пользователь с ID ${userId} не найден в Битрикс24`);
			return;
		}

		// Ищем пользователя в нашей базе по email
		if (!bitrixUser.email) {
			this.logger.warn(`У пользователя ${userId} нет email для поиска в нашей базе`);
			return;
		}

		// Ищем пользователя в нашей базе по email
		const existingUser = await this.em.findOne(UserEntity, { email: bitrixUser.email });

		if (existingUser) {
			// Обновляем существующего пользователя
			await this.updateExistingUser(existingUser, bitrixUser);
		} else {
			// Создаем нового пользователя
			await this.createNewUser(bitrixUser);
		}
	}

	/**
	 * Обновляет существующего пользователя данными из Битрикс24
	 */
	private async updateExistingUser(
		existingUser: UserEntity,
		bitrixUser: Bitrix24User,
	): Promise<void> {
		try {
			// Обновляем другие поля если они изменились
			const updateData: Record<string, unknown> = {};

			// Всегда синхронизируем bitrixId
			updateData['bitrixId'] = bitrixUser.id;

			if (bitrixUser.name && existingUser.name !== bitrixUser.name) {
				updateData.name = bitrixUser.name;
			}
			if (bitrixUser.lastName && existingUser.lastName !== bitrixUser.lastName) {
				updateData.lastName = bitrixUser.lastName;
			}
			if (bitrixUser.secondName && existingUser.secondName !== bitrixUser.secondName) {
				updateData.secondName = bitrixUser.secondName;
			}
			if (bitrixUser.phone && existingUser.phoneWork !== bitrixUser.phone) {
				updateData.phoneWork = bitrixUser.phone;
			}
			if (existingUser.active !== bitrixUser.active) {
				updateData.active = bitrixUser.active;
			}

			// Если есть изменения, обновляем пользователя
			if (Object.keys(updateData).length > 0) {
				const dto: UserUpdateType = {
					id: existingUser.id,
					...(updateData as Partial<UserCreateType>),
				};
				await this.userService.update(existingUser.id, dto);
				this.logger.log(`Пользователь ${existingUser.id} обновлен данными из Битрикс24`);
			}
		} catch (error) {
			this.logger.error(`Ошибка обновления пользователя ${existingUser.id}:`, error);
		}
	}

	/**
	 * Создает нового пользователя на основе данных из Битрикс24
	 */
	private async createNewUser(bitrixUser: Bitrix24User): Promise<void> {
		try {
			const newUserData = {
				name: bitrixUser.name,
				lastName: bitrixUser.lastName,
				secondName: bitrixUser.secondName,
				email: bitrixUser.email,
				phoneWork: bitrixUser.phone,
				active: bitrixUser.active,
				bitrixId: bitrixUser.id,
				showInListManager: false,
				showInMonitor: false,
				isFake: false,
			};

			const createdUser = await this.userService.create(newUserData);
			this.logger.log(
				`Создан новый пользователь ${createdUser.id} на основе данных из Битрикс24`,
			);
		} catch (error) {
			this.logger.error(`Ошибка создания нового пользователя:`, error);
		}
	}
}
