import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { EntityManager } from '@mikro-orm/postgresql';
import { Bitrix24TokenEntity } from '../entity/bitrix-token.entyty';
import { Bitrix24Config } from '@ets/config';

export interface Bitrix24User {
	id: string;
	email: string;
	phoneInner?: string | null; // UF_PHONE_INNER - внутренний телефон для ext
	phoneWork?: string | null; // WORK_PHONE - рабочий телефон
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
	 * Создает активность типа "Звонок" с прикрепленной записью разговора
	 * Использует telephony.externalcall API для правильного отображения записи как аудиоплеера
	 * Это правильный способ для интеграции внешней телефонии с Bitrix24
	 * @param fileBuffer - Buffer файла записи звонка (читается из NAS)
	 * @param fileName - Имя файла записи
	 * @param bitrixUserId - ID пользователя Bitrix24 из CallEntity (по умолчанию 17)
	 * @param incoming - true = входящий (TYPE=1), false = исходящий (TYPE=2)
	 */
	async addCallActivity(
		entityType: 'contact' | 'deal',
		entityId: string,
		subject: string,
		fileBuffer: Buffer,
		fileName: string,
		phoneNumber?: string,
		duration?: number,
		bitrixUserId?: number,
		incoming?: boolean,
	): Promise<{ result: number }> {
		try {
			this.logger.log(
				`Adding call activity to ${entityType} ${entityId} with file: ${fileName}, size: ${fileBuffer?.length || 0} bytes`,
			);

			if (!fileBuffer || fileBuffer.length === 0) {
				throw new Error('File buffer is required');
			}

			this.logger.log(`File buffer size: ${fileBuffer.length} bytes`);

			// Используем bitrixUserId из CallEntity, если не передан - используем 17 как дефолт
			const userId = bitrixUserId || 17;
			// TYPE: 1 = входящий, 2 = исходящий (incoming=true → 1, incoming=false → 2)
			const callType = incoming === false ? 1 : 2;
			this.logger.log(
				`Using Bitrix user ID: ${userId}, call type: ${callType} (incoming: ${incoming})`,
			);

			// Регистрируем внешний звонок через telephony.externalcall.register
			const registerParams = {
				USER_ID: userId, // ID пользователя Bitrix24 - ОБЯЗАТЕЛЬНО!
				PHONE_NUMBER: phoneNumber || 'unknown', // Номер внешнего абонента
				TYPE: callType, // 1 = входящий, 2 = исходящий
				CALL_START_DATE: new Date().toISOString(),
				CRM_CREATE: 0, // Не создавать новые CRM сущности, мы уже имеем контакт/сделку
				CRM_ENTITY_TYPE: entityType === 'contact' ? 'CONTACT' : 'DEAL', // Привязка к CRM
				CRM_ENTITY_ID: Number(entityId), // ID сущности CRM
				SHOW: 0, // Не показывать карточку звонка (звонок уже завершен)
			};

			this.logger.log(
				`telephony.externalcall.register params: ${JSON.stringify(registerParams)}`,
			);

			const callRegisterResult = await this.restCall<any>(
				'telephony.externalcall.register',
				registerParams,
			);

			this.logger.log(
				`telephony.externalcall.register response: ${JSON.stringify(callRegisterResult)}`,
			);

			if (!callRegisterResult || !callRegisterResult.CALL_ID) {
				this.logger.error(
					`Failed to register external call. Response: ${JSON.stringify(callRegisterResult)}`,
				);
				throw new Error(
					`Failed to register external call. Response: ${JSON.stringify(callRegisterResult)}`,
				);
			}

			const callId = callRegisterResult.CALL_ID;
			this.logger.log(`External call registered, callId: ${callId}`);

			// Завершаем звонок через telephony.externalcall.finish (БЕЗ RECORD_URL - запись прикрепим отдельно)
			const finishParams = {
				CALL_ID: callId,
				USER_ID: userId,
				DURATION: duration || 0,
				STATUS_CODE: 200, // 200 = успешный звонок
				ADD_TO_CHAT: 0, // Не добавлять в чат
			};

			this.logger.log(
				`telephony.externalcall.finish params: ${JSON.stringify(finishParams)}`,
			);

			const finishResult = await this.restCall<any>(
				'telephony.externalcall.finish',
				finishParams,
			);

			this.logger.log(
				`telephony.externalcall.finish response: ${JSON.stringify(finishResult)}`,
			);

			// Bitrix24 может вернуть разные структуры ответа
			if (!finishResult) {
				this.logger.error(
					`Failed to finish external call. Response: ${JSON.stringify(finishResult)}`,
				);
				throw new Error(
					`Failed to finish external call. Response: ${JSON.stringify(finishResult)}`,
				);
			}

			// Прикрепляем запись через отдельный метод telephony.externalcall.attachRecord
			// Передаём файл как base64 через параметры FILENAME и FILE_CONTENT
			const base64Content = fileBuffer.toString('base64');
			const attachParams = {
				CALL_ID: callId,
				FILENAME: fileName,
				FILE_CONTENT: base64Content,
			};

			this.logger.log(
				`telephony.externalcall.attachRecord params: CALL_ID=${callId}, FILENAME=${fileName}, FILE_CONTENT length=${base64Content.length} chars`,
			);

			try {
				const attachResult = await this.restCall<any>(
					'telephony.externalcall.attachRecord',
					attachParams,
				);
				this.logger.log(
					`telephony.externalcall.attachRecord response: ${JSON.stringify(attachResult)}`,
				);
			} catch (attachError) {
				this.logger.warn(`Failed to attach record via attachRecord, error: ${attachError}`);
				// Не прерываем выполнение, звонок уже зарегистрирован
			}

			this.logger.log(
				`Call activity added successfully via telephony.externalcall API to ${entityType} ${entityId}, callId: ${callId}`,
			);
			// Возвращаем оригинальный CALL_ID как строку для сохранения в bitrixId
			return { result: callId };
		} catch (error) {
			this.logger.error(
				`Ошибка добавления активности звонка через telephony.externalcall для ${entityType} ${entityId}:`,
				error,
			);
			throw error;
		}
	}

	/**
	 * Альтернативный метод создания активности через crm.activity.add
	 * Используется как fallback, если telephony.externalcall недоступен
	 */
	private async addCallActivityViaCrmActivity(
		entityType: 'contact' | 'deal',
		entityId: string,
		subject: string,
		fileId: number,
		phoneNumber?: string,
	): Promise<{ result: number }> {
		const params: any = {
			fields: {
				OWNER_TYPE_ID: entityType === 'contact' ? 3 : 2,
				OWNER_ID: entityId,
				TYPE_ID: 2, // Тип активности: 2 — Звонок
				SUBJECT: subject,
				COMPLETED: 'Y',
				FILES: [fileId], // Используем ID загруженного файла
			},
		};

		if (phoneNumber) {
			params.fields['COMMUNICATIONS'] = [
				{
					ENTITY_ID: entityId,
					ENTITY_TYPE_ID: entityType === 'contact' ? 3 : 2,
					TYPE: 'PHONE',
					VALUE: phoneNumber,
				},
			];
		}

		const result = await this.restCall<number>('crm.activity.add', params);
		this.logger.log(
			`Call activity added via crm.activity.add to ${entityType} ${entityId}, activityId: ${result}`,
		);
		return { result };
	}

	/**
	 * Загружает файл в Bitrix24 для использования в CRM активностях
	 * Использует disk.folder.uploadfile с правильным форматом fileData
	 */
	private async uploadFileForActivity(
		fileBuffer: Buffer,
		fileName: string,
	): Promise<{ id: number } | null> {
		try {
			this.logger.log(
				`Uploading file for activity: ${fileName}, size: ${fileBuffer.length} bytes`,
			);

			// Получаем текущего пользователя
			const currentUser = await this.restCall<any>('user.current');
			if (!currentUser || !currentUser.ID) {
				this.logger.error('Failed to get current user');
				return null;
			}

			// Пытаемся найти папку "Телефония — записи звонков" на общем диске
			// Если не найдем, используем корневую папку общего диска
			let folderId: string | null = null;

			try {
				// Пытаемся получить корневую папку общего диска
				const sharedFolder = await this.restCall<any>('disk.folder.get', {
					id: 'shared_files_s1',
				});
				folderId = sharedFolder?.ID || null;

				// Пытаемся найти папку "Телефония — записи звонков"
				if (folderId) {
					const folders = await this.restCall<any[]>('disk.folder.getchildren', {
						id: folderId,
					});
					const phoneFolder = folders?.find(
						(f: any) => f.NAME === 'Телефония — записи звонков',
					);
					if (phoneFolder) {
						folderId = phoneFolder.ID;
						this.logger.log(`Found "Телефония — записи звонков" folder: ${folderId}`);
					}
				}
			} catch (error) {
				this.logger.warn(`Error finding phone records folder, using root folder:`, error);
			}

			// Если не нашли папку, используем корневую папку общего диска
			if (!folderId) {
				try {
					const sharedFolder = await this.restCall<any>('disk.folder.get', {
						id: 'shared_files_s1',
					});
					folderId = sharedFolder?.ID || null;
				} catch (error) {
					this.logger.warn(`Error getting shared folder, trying user folder:`, error);
					// В крайнем случае используем папку пользователя
					const userFolder = await this.restCall<any>('disk.folder.get', {
						id: `user_${currentUser.ID}`,
					});
					folderId = userFolder?.ID || null;
				}
			}

			if (!folderId) {
				this.logger.error('Failed to get disk folder ID');
				return null;
			}

			// Преобразуем Buffer в base64
			const base64Content = fileBuffer.toString('base64');

			// Загружаем файл через disk.folder.uploadfile с правильным форматом fileData
			// Формат: fileData: [fileName, base64Content]
			const uploadResult = await this.restCall<{ ID: number }>('disk.folder.uploadfile', {
				id: folderId,
				fileData: [fileName, base64Content],
			});

			if (uploadResult && uploadResult.ID) {
				this.logger.log(
					`File uploaded successfully for activity: ${fileName}, fileId: ${uploadResult.ID}`,
				);
				return { id: Number(uploadResult.ID) };
			}

			this.logger.warn(
				`File upload returned unexpected result: ${JSON.stringify(uploadResult)}`,
			);
			return null;
		} catch (error) {
			this.logger.error(
				`Ошибка загрузки файла ${fileName} для активности в Битрикс24:`,
				error,
			);
			return null;
		}
	}

	/**
	 * Загружает файл в Битрикс24 и возвращает ID файла
	 * Использует disk.folder.uploadfile для загрузки файла в корневую папку диска
	 */
	async uploadFile(fileBuffer: Buffer, fileName: string): Promise<{ id: number } | null> {
		try {
			this.logger.log(
				`Starting file upload to Bitrix24: ${fileName}, size: ${fileBuffer.length} bytes`,
			);

			// Получаем ID корневой папки диска пользователя
			const currentUser = await this.restCall<any>('user.current');
			if (!currentUser || !currentUser.ID) {
				this.logger.error('Failed to get current user');
				return null;
			}

			// Получаем корневую папку диска
			const diskFolder = await this.restCall<any>('disk.folder.get', {
				id: 'shared_files_s1', // Корневая папка общего диска
			});

			// Если не получилось, пробуем получить папку пользователя
			let folderId = diskFolder?.ID;
			if (!folderId) {
				const userFolder = await this.restCall<any>('disk.folder.get', {
					id: `user_${currentUser.ID}`,
				});
				folderId = userFolder?.ID;
			}

			if (!folderId) {
				this.logger.error('Failed to get disk folder ID');
				return null;
			}

			// Преобразуем Buffer в base64
			const base64Content = fileBuffer.toString('base64');

			// Загружаем файл через disk.folder.uploadfile
			const uploadResult = await this.restCall<{ ID: number }>('disk.folder.uploadfile', {
				id: folderId,
				data: {
					NAME: fileName,
					fileContent: base64Content,
				},
			});

			if (uploadResult && uploadResult.ID) {
				this.logger.log(
					`File uploaded successfully: ${fileName}, fileId: ${uploadResult.ID}`,
				);
				return { id: Number(uploadResult.ID) };
			}

			this.logger.warn(
				`File upload returned unexpected result: ${JSON.stringify(uploadResult)}`,
			);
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

	/**
	 * Ищет сделку по callId (UF_CRM_MGO_CC_ENTRY_ID)
	 * @param callId - ID звонка из Mango
	 * @returns ID сделки или null
	 */
	async findDealByMangoCallId(callId: string): Promise<string | null> {
		try {
			const result = await this.restCall<any[]>('crm.deal.list', {
				filter: {
					UF_CRM_MGO_CC_ENTRY_ID: callId,
				},
				select: ['ID'],
			});

			if (result && result.length > 0) {
				this.logger.log(`Found existing deal ${result[0].ID} for Mango callId ${callId}`);
				return result[0].ID;
			}

			return null;
		} catch (error) {
			this.logger.error(`Ошибка поиска сделки по Mango callId ${callId}:`, error);
			return null;
		}
	}

	/**
	 * Получает все стадии воронки (категории) сделок
	 * @param categoryId - ID воронки (категории)
	 * @returns Массив стадий с ID и названиями
	 */
	async getDealStages(
		categoryId: number,
	): Promise<Array<{ id: string; name: string; sort: number }>> {
		try {
			const result = await this.restCall<any>('crm.dealcategory.stage.list', {
				id: categoryId,
			});

			if (result && Array.isArray(result)) {
				return result.map((stage: any) => ({
					id: stage.STATUS_ID,
					name: stage.NAME,
					sort: stage.SORT || 0,
				}));
			}

			return [];
		} catch (error) {
			this.logger.error(`Ошибка получения стадий воронки ${categoryId}:`, error);
			return [];
		}
	}

	/**
	 * Ищет активную сделку по контакту в определенной воронке и стадиях
	 * @param contactId - ID контакта в Битриксе
	 * @param categoryId - ID воронки (например, 9)
	 * @param stageIds - Массив ID стадий для проверки
	 * @returns Данные сделки или null
	 */
	async findActiveDealByContact(
		contactId: string,
		categoryId: number,
		stageIds: string[],
	): Promise<{ id: string; stageId: string } | null> {
		try {
			const result = await this.restCall<any[]>('crm.deal.list', {
				filter: {
					CONTACT_ID: contactId,
					CATEGORY_ID: categoryId,
					STAGE_ID: stageIds,
				},
				select: ['ID', 'STAGE_ID'],
				order: { DATE_CREATE: 'DESC' },
			});

			if (result && result.length > 0) {
				this.logger.log(
					`Found active deal ${result[0].ID} for contact ${contactId} in category ${categoryId}`,
				);
				return { id: result[0].ID, stageId: result[0].STAGE_ID };
			}

			return null;
		} catch (error) {
			this.logger.error(`Ошибка поиска активной сделки для контакта ${contactId}:`, error);
			return null;
		}
	}

	/**
	 * Обновляет сделку в Битрикс24 через crm.deal.update
	 * @param dealId - ID сделки
	 * @param fields - Поля для обновления
	 */
	async updateDeal(dealId: string, fields: any): Promise<{ result: boolean }> {
		try {
			const params = {
				id: dealId,
				...(fields.fields ? fields : { fields }),
			};
			const result = await this.restCall<boolean>('crm.deal.update', params);
			return { result };
		} catch (error) {
			this.logger.error(`Ошибка обновления сделки ${dealId} в Битрикс24:`, error);
			throw error;
		}
	}

	/**
	 * Обновляет сделку в Битрикс24 через универсальный метод crm.item.update
	 * Этот метод может поддерживать изменение CATEGORY_ID (нужно протестировать)
	 * @param dealId - ID сделки
	 * @param fields - Поля для обновления (включая CATEGORY_ID если нужно)
	 */
	async updateDealViaItem(dealId: string, fields: any): Promise<{ result: boolean }> {
		try {
			// Извлекаем поля: если передан объект { fields: {...} }, берем fields, иначе используем сам объект
			const dealFields = fields.fields || fields;

			// Преобразуем ID в число, так как Bitrix24 API ожидает числовой формат
			const dealIdNum = Number(dealId);
			if (isNaN(dealIdNum)) {
				throw new Error(`Некорректный ID сделки: ${dealId}`);
			}

			// Проверяем существование сделки перед обновлением
			const existingDeal = await this.getDealById(dealId);
			if (!existingDeal) {
				throw new Error(`Сделка с ID ${dealId} не найдена в Bitrix24`);
			}

			const params = {
				entityTypeId: 2, // 2 = Deal (сделка)
				id: dealIdNum, // ID должен быть числом
				fields: dealFields, // Поля передаем напрямую
			};
			const result = await this.restCall<boolean>('crm.item.update', params);
			return { result };
		} catch (error) {
			this.logger.error(
				`Ошибка обновления сделки ${dealId} через crm.item.update в Битрикс24:`,
				error,
			);
			throw error;
		}
	}

	/**
	 * Получает сделку по ID
	 * @param dealId - ID сделки
	 */
	async getDealById(dealId: string): Promise<any | null> {
		try {
			const result = await this.restCall<any>('crm.deal.get', {
				id: dealId,
			});
			return result || null;
		} catch (error) {
			this.logger.error(`Ошибка получения сделки ${dealId} из Битрикс24:`, error);
			return null;
		}
	}

	/**
	 * Выполняет batch-запрос к Bitrix24 API
	 * @param commands - Объект с командами, где ключ - имя команды, значение - метод API (может содержать параметры в URL)
	 * @param halt - Прерывать ли выполнение при ошибке (по умолчанию false)
	 * @returns Результаты выполнения команд в формате { result: { [cmdName]: result }, result_error: {...} }
	 */
	async batch(
		commands: Record<string, string>,
		halt = false,
	): Promise<{
		result: Record<string, any>;
		result_error: Record<string, any>;
	}> {
		try {
			const response = await this.restCall<any>('batch', {
				halt: halt ? 1 : 0,
				cmd: commands,
			});

			// restCall возвращает data.result если оно есть, иначе сам data
			// Согласно документации Bitrix24, ответ batch имеет структуру:
			// { result: { result: {...}, result_error: {...} } }
			// restCall извлекает result, поэтому получаем: { result: {...}, result_error: {...} }
			// То есть response уже содержит { result: {...}, result_error: {...} }
			return {
				result: response?.result || {},
				result_error: response?.result_error || {},
			};
		} catch (error) {
			this.logger.error('Ошибка выполнения batch-запроса в Битрикс24:', error);
			throw error;
		}
	}

	/**
	 * Преобразует объект в URL-encoded строку для Bitrix24 API
	 * Формат: fields[TITLE]=value&fields[CATEGORY_ID]=value
	 */
	private objectToUrlParams(obj: Record<string, any>, prefix = ''): string {
		const params: string[] = [];

		for (const [key, value] of Object.entries(obj)) {
			if (value === null || value === undefined) {
				continue;
			}

			const paramKey = prefix ? `${prefix}[${key}]` : key;

			if (Array.isArray(value)) {
				this.addArrayParams(params, value, paramKey);
			} else if (typeof value === 'object') {
				params.push(this.objectToUrlParams(value, paramKey));
			} else {
				params.push(this.encodeParam(paramKey, String(value)));
			}
		}

		return params.join('&');
	}

	/**
	 * Добавляет параметры массива в URL-строку
	 */
	private addArrayParams(params: string[], array: any[], paramKey: string): void {
		array.forEach((item, index) => {
			const arrayKey = `${paramKey}[${index}]`;

			if (typeof item === 'object' && item !== null) {
				params.push(this.objectToUrlParams(item, arrayKey));
			} else {
				params.push(this.encodeParam(arrayKey, String(item)));
			}
		});
	}

	/**
	 * Кодирует параметр в формат key=value
	 */
	private encodeParam(key: string, value: string): string {
		return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
	}

	/**
	 * Создает несколько сделок батчингом (до 50 за раз)
	 * @param deals - Массив объектов с полями сделок
	 * @returns Массив ID созданных сделок в том же порядке
	 */
	async createDealsBatch(deals: Array<{ fields: any }>): Promise<Array<number | null>> {
		if (deals.length === 0) {
			return [];
		}

		// Bitrix24 ограничивает batch до 50 команд
		const BATCH_LIMIT = 50;
		const results: Array<number | null> = [];

		for (let i = 0; i < deals.length; i += BATCH_LIMIT) {
			const batch = deals.slice(i, i + BATCH_LIMIT);
			const commands: Record<string, string> = {};

			// Формируем команды с параметрами в URL (URL-encoded)
			batch.forEach((deal, index) => {
				const cmdName = `deal${i + index}`;
				// Преобразуем fields в URL формат: fields[TITLE]=value&fields[CATEGORY_ID]=value
				const fieldsParams = this.objectToUrlParams(deal.fields, 'fields');
				commands[cmdName] = `crm.deal.add?${fieldsParams}`;
			});

			try {
				const batchResult = await this.batch(commands, false);

				const batchIds = batch.map((_, index) => {
					const cmdName = `deal${i + index}`;
					const result = batchResult.result[cmdName];
					const error = batchResult.result_error[cmdName];

					if (error) {
						this.logger.error(`Ошибка создания сделки ${cmdName}:`, error);
						return null;
					}

					// crm.deal.add возвращает число (ID сделки)
					const dealId = result != null ? Number(result) : null;
					return dealId;
				});

				const successCount = batchIds.filter(id => id != null).length;
				if (successCount > 0) {
					this.logger.log(
						`Успешно создано ${successCount} из ${batch.length} сделок (пакет ${Math.floor(i / BATCH_LIMIT) + 1})`,
					);
				}

				results.push(...batchIds);
			} catch (error) {
				this.logger.error(
					`Ошибка batch создания сделок (пакет ${Math.floor(i / BATCH_LIMIT) + 1}):`,
					error,
				);
				// В случае ошибки добавляем null для всех сделок в этом батче
				results.push(...new Array(batch.length).fill(null));
			}
		}

		return results;
	}

	/**
	 * Обновляет несколько сделок батчингом (до 50 за раз)
	 * @param deals - Массив объектов с ID и полями для обновления
	 * @returns Объект с результатами и ошибками: { results: Array<boolean | null>, errors: Map<string, Error> }
	 */
	async updateDealsBatch(deals: Array<{ id: string; fields: any }>): Promise<{
		results: Array<boolean | null>;
		errors: Map<string, Error>;
	}> {
		if (deals.length === 0) {
			return { results: [], errors: new Map() };
		}

		// Bitrix24 ограничивает batch до 50 команд
		const BATCH_LIMIT = 50;
		const results: Array<boolean | null> = [];
		const errors = new Map<string, Error>();

		for (let i = 0; i < deals.length; i += BATCH_LIMIT) {
			const batch = deals.slice(i, i + BATCH_LIMIT);
			const commands: Record<string, string> = {};

			// Формируем команды с параметрами в URL (URL-encoded)
			batch.forEach((deal, index) => {
				const cmdName = `deal${i + index}`;
				// Преобразуем fields в URL формат: fields[STAGE_ID]=value
				const fieldsParams = this.objectToUrlParams(deal.fields, 'fields');
				commands[cmdName] =
					`crm.deal.update?id=${encodeURIComponent(deal.id)}&${fieldsParams}`;
			});

			try {
				const batchResult = await this.batch(commands, false);
				const batchResults = batch.map((deal, index) => {
					const cmdName = `deal${i + index}`;
					const result = batchResult.result[cmdName];
					const error = batchResult.result_error[cmdName];

					if (error) {
						// Сохраняем ошибку
						const errorObj = new Error(
							typeof error === 'string' ? error : JSON.stringify(error),
						);
						errors.set(deal.id, errorObj);
						this.logger.error(`Ошибка обновления сделки ${deal.id}:`, error);
						return null;
					}

					// Если результат отсутствует, возвращаем null
					if (result === undefined) {
						this.logger.error(`Отсутствует результат обновления сделки ${deal.id}`);
						return null;
					}

					// crm.deal.update возвращает boolean
					return result === true;
				});

				const successCount = batchResults.filter(r => r === true).length;
				if (successCount > 0) {
					this.logger.log(
						`Успешно обновлено ${successCount} из ${batch.length} сделок (пакет ${Math.floor(i / BATCH_LIMIT) + 1})`,
					);
				}

				results.push(...batchResults);
			} catch (error) {
				this.logger.error(
					`Ошибка batch обновления сделок (пакет ${Math.floor(i / BATCH_LIMIT) + 1}):`,
					error,
				);
				// В случае ошибки добавляем null для всех сделок в этом батче и сохраняем ошибку
				batch.forEach(deal => {
					errors.set(deal.id, error as Error);
				});
				results.push(...new Array(batch.length).fill(null));
			}
		}

		return { results, errors };
	}

	/**
	 * Обновляет сделки через crm.item.update батчингом (до 50 за раз)
	 * Используется для изменения CATEGORY_ID и других полей
	 * @param deals - Массив объектов с ID и полями сделок
	 * @returns Объект с результатами и ошибками
	 */
	async updateDealsViaItemBatch(deals: Array<{ id: string; fields: any }>): Promise<{
		results: Array<boolean | null>;
		errors: Map<string, Error>;
	}> {
		if (deals.length === 0) {
			return { results: [], errors: new Map() };
		}

		// Bitrix24 ограничивает batch до 50 команд
		const BATCH_LIMIT = 50;
		const results: Array<boolean | null> = [];
		const errors = new Map<string, Error>();

		for (let i = 0; i < deals.length; i += BATCH_LIMIT) {
			const batch = deals.slice(i, i + BATCH_LIMIT);
			const commands: Record<string, string> = {};

			// Формируем команды с параметрами в URL (URL-encoded)
			batch.forEach((deal, index) => {
				const cmdName = `deal${i + index}`;
				const dealIdNum = Number(deal.id);
				if (isNaN(dealIdNum)) {
					errors.set(deal.id, new Error(`Некорректный ID сделки: ${deal.id}`));
					return;
				}

				// Преобразуем fields в URL формат: fields[STAGE_ID]=value&fields[CATEGORY_ID]=value
				const fieldsParams = this.objectToUrlParams(deal.fields, 'fields');
				// Формируем команду для crm.item.update
				commands[cmdName] =
					`crm.item.update?entityTypeId=2&id=${dealIdNum}&${fieldsParams}`;
			});

			try {
				const batchResult = await this.batch(commands, false);
				const batchResults = batch.map((deal, index) => {
					const cmdName = `deal${i + index}`;
					const result = batchResult.result[cmdName];
					const error = batchResult.result_error[cmdName];

					if (error) {
						// Сохраняем ошибку
						const errorObj = new Error(
							typeof error === 'string' ? error : JSON.stringify(error),
						);
						errors.set(deal.id, errorObj);
						this.logger.error(
							`Ошибка обновления сделки ${deal.id} через crm.item.update:`,
							error,
						);
						return null;
					}

					// Если результат отсутствует, возвращаем null
					if (result === undefined) {
						this.logger.error(
							`Отсутствует результат обновления сделки ${deal.id} через crm.item.update`,
						);
						return null;
					}

					// crm.item.update возвращает boolean
					return result === true;
				});

				const successCount = batchResults.filter(r => r === true).length;
				if (successCount > 0) {
					this.logger.log(
						`Успешно обновлено ${successCount} из ${batch.length} сделок через crm.item.update (пакет ${Math.floor(i / BATCH_LIMIT) + 1})`,
					);
				}

				results.push(...batchResults);
			} catch (error) {
				this.logger.error(
					`Ошибка batch обновления сделок через crm.item.update (пакет ${Math.floor(i / BATCH_LIMIT) + 1}):`,
					error,
				);
				// В случае ошибки добавляем null для всех сделок в этом батче и сохраняем ошибку
				batch.forEach(deal => {
					errors.set(deal.id, error as Error);
				});
				results.push(...new Array(batch.length).fill(null));
			}
		}

		return { results, errors };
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

	async restCall<T>(method: string, params?: Record<string, unknown>): Promise<T> {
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
				select: ['ID', 'EMAIL', 'UF_PHONE_INNER', 'WORK_PHONE'],
			});

			if (result && result.length > 0) {
				const user = result[0];
				return {
					id: user.ID,
					email: user.EMAIL || '',
					phoneInner: user.UF_PHONE_INNER || null,
					phoneWork: user.WORK_PHONE || null,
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
				select: ['ID', 'EMAIL', 'UF_PHONE_INNER', 'WORK_PHONE'],
			});

			if (result && result.length > 0) {
				const user = result[0];
				return {
					id: user.ID,
					email: user.EMAIL || '',
					phoneInner: user.UF_PHONE_INNER || null,
					phoneWork: user.WORK_PHONE || null,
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
	 * Получает всех пользователей из Битрикс24
	 */
	async getAllUsers(): Promise<Bitrix24User[]> {
		try {
			const result = await this.restCall<any[]>('user.get', {
				select: ['ID', 'EMAIL', 'UF_PHONE_INNER', 'WORK_PHONE'],
			});

			if (result && result.length > 0) {
				return result.map(user => ({
					id: user.ID,
					email: user.EMAIL || '',
					phoneInner: user.UF_PHONE_INNER || null,
					phoneWork: user.WORK_PHONE || null,
				}));
			}

			return [];
		} catch (error) {
			this.logger.error('Ошибка получения всех пользователей из Битрикс24:', error);
			return [];
		}
	}

	/**
	 * Создает задачу в Битрикс24
	 * @param params - Параметры задачи
	 * @returns ID созданной задачи или null при ошибке
	 */
	async createTask(params: {
		title: string;
		responsibleId: number;
		createdBy: number;
		auditors?: number[];
		deadline?: string;
		description?: string;
		ufCrmTask?: string[];
		/** Включить контроль: постановщик должен принять результат после завершения задачи (TASK_CONTROL) */
		taskControl?: boolean;
	}): Promise<number | null> {
		try {
			const fields: Record<string, unknown> = {
				TITLE: params.title,
				RESPONSIBLE_ID: params.responsibleId,
				CREATED_BY: params.createdBy,
			};

			if (params.auditors?.length) {
				fields.AUDITORS = params.auditors;
			}
			if (params.deadline) {
				fields.DEADLINE = params.deadline;
			}
			if (params.description) {
				fields.DESCRIPTION = params.description;
			}
			if (params.ufCrmTask?.length) {
				fields.UF_CRM_TASK = params.ufCrmTask;
			}
			if (params.taskControl === true) {
				fields.TASK_CONTROL = 'Y';
			}

			const result = await this.restCall<{ task: { id: string } }>('tasks.task.add', {
				fields,
			});

			if (result?.task?.id) {
				this.logger.log(`Задача создана в Битрикс24, ID: ${result.task.id}`);
				return Number(result.task.id);
			}

			return null;
		} catch (error) {
			this.logger.error('Ошибка создания задачи в Битрикс24:', error);
			return null;
		}
	}

	// ========== Open Lines (imconnector) ==========

	async sendConnectorMessages(params: {
		connectorId: string;
		lineId: string;
		messages: Array<{
			user: { id: string; name: string; last_name?: string; phone?: string; email?: string };
			message: {
				id: string;
				date: number;
				text?: string;
				files?: Array<{ url: string; name: string }>;
				disable_crm?: 'Y';
			};
			chat: {
			id: string;
			name?: string;
			url?: string;
			/** Привязка чата к сущности CRM (DEAL, LEAD, CONTACT, COMPANY). Для связи сессии с сделкой. */
			entity_type?: string;
			entity_id?: string;
		};
		}>;
	}): Promise<any> {
		return this.restCall('imconnector.send.messages', {
			CONNECTOR: params.connectorId,
			LINE: params.lineId,
			MESSAGES: params.messages,
		});
	}

	/**
	 * Берёт диалог на себя (текущий пользователь становится оператором этой сессии).
	 * Вызов перед createLeadFromOpenLineChat может устранить ERROR_USER_NOT_OPERATOR.
	 * @see https://apidocs.bitrix24.ru/api-reference/imopenlines/openlines/operators/imopenlines-operator-answer.html
	 */
	async operatorAnswer(chatId: number): Promise<boolean> {
		const result = await this.restCall<boolean>('imopenlines.operator.answer', {
			CHAT_ID: chatId,
		});
		return result === true;
	}

	/**
	 * Создаёт лид по диалогу открытой линии и привязывает чат к этому лиду.
	 * CHAT_ID — внутренний ID чата в Битрикс24 (из ответа imconnector.send.messages).
	 * Возвращает { success, leadId?, rawCrmLeadCreateResult, rawDialogGetResult? } — сырые ответы для лога.
	 * @see https://apidocs.bitrix24.ru/api-reference/imopenlines/openlines/sessions/imopenlines-crm-lead-create.html
	 */
	async createLeadFromOpenLineChat(chatId: number): Promise<{
		success: boolean;
		leadId?: number;
		dealId?: number;
		rawCrmLeadCreateResult: unknown;
		rawDialogGetResult?: Record<string, unknown> | null;
	}> {
		const result = await this.restCall<unknown>('imopenlines.crm.lead.create', {
			CHAT_ID: chatId,
		});
		const success = result === true || (typeof result === 'number' && result > 0);
		let leadId: number | undefined;
		let dealId: number | undefined;
		let rawDialogGetResult: Record<string, unknown> | null | undefined;
		if (typeof result === 'number' && result > 0) {
			leadId = result;
		}
		if (success) {
			const dialogResult = await this.getLeadIdAndRawDialogByOpenLineChatId(chatId);
			if (leadId == null) leadId = dialogResult.leadId;
			dealId = dialogResult.dealId;
			rawDialogGetResult = dialogResult.rawDialog;
		}
		return { success, leadId, dealId, rawCrmLeadCreateResult: result, rawDialogGetResult };
	}

	/**
	 * Получает информацию о диалоге открытой линии. После создания лида из чата в ответе может быть ENTITY_ID (id лида).
	 * @see https://apidocs.bitrix24.ru/api-reference/imopenlines/openlines/sessions/imopenlines-dialog-get.html
	 */
	async getOpenLineDialog(chatId: number): Promise<Record<string, unknown> | null> {
		try {
			const result = await this.restCall<Record<string, unknown>>('imopenlines.dialog.get', {
				CHAT_ID: chatId,
			});
			return result && typeof result === 'object' ? result : null;
		} catch {
			return null;
		}
	}

	/**
	 * Парсит entity_data_2 из ответа imopenlines.dialog.get.
	 * Формат: "LEAD|0|COMPANY|0|CONTACT|24536|DEAL|116834" → пары TYPE|ID.
	 */
	private parseEntityData2(entityData2: unknown): { leadId?: number; dealId?: number } {
		const str = typeof entityData2 === 'string' ? entityData2 : '';
		const parts = str.split('|');
		const result: { leadId?: number; dealId?: number } = {};
		for (let i = 0; i + 1 < parts.length; i += 2) {
			const type = (parts[i] ?? '').toUpperCase();
			const id = parseInt(parts[i + 1] ?? '', 10);
			if (Number.isNaN(id)) continue;
			if (type === 'LEAD' && id > 0) result.leadId = id;
			if (type === 'DEAL' && id > 0) result.dealId = id;
		}
		return result;
	}

	/** Извлекает ID лида и сделки из диалога открытой линии, возвращает сырой ответ dialog.get для лога. */
	private async getLeadIdAndRawDialogByOpenLineChatId(
		chatId: number,
	): Promise<{ leadId?: number; dealId?: number; rawDialog: Record<string, unknown> | null }> {
		const dialog = await this.getOpenLineDialog(chatId);
		if (!dialog) return { rawDialog: null };
		const entityType = dialog.ENTITY_TYPE ?? dialog.entityType;
		const entityId = dialog.ENTITY_ID ?? dialog.entityId;
		let leadId: number | undefined;
		if (String(entityType).toUpperCase() === 'LEAD' && entityId != null) {
			const n = Number(entityId);
			leadId = Number.isNaN(n) ? undefined : n;
		}
		const fromEntityData2 = this.parseEntityData2(dialog.entity_data_2 ?? dialog.ENTITY_DATA_2);
		if (fromEntityData2.leadId != null) leadId = fromEntityData2.leadId;
		const dealId = fromEntityData2.dealId;
		return { leadId, dealId, rawDialog: dialog };
	}

	async sendConnectorDeliveryStatus(params: {
		connectorId: string;
		lineId: string;
		messages: Array<{
			im: { chat_id: number; message_id: number };
			message: { id: number[] };
			chat: { id: string };
		}>;
	}): Promise<any> {
		return this.restCall('imconnector.send.status.delivery', {
			CONNECTOR: params.connectorId,
			LINE: params.lineId,
			MESSAGES: params.messages,
		});
	}

	async registerConnector(params: {
		id: string;
		name: string;
		icon: { DATA_IMAGE: string; COLOR: string; SIZE: string; POSITION: string };
		placementHandler: string;
	}): Promise<any> {
		return this.restCall('imconnector.register', {
			ID: params.id,
			NAME: params.name,
			ICON: params.icon,
			PLACEMENT_HANDLER: params.placementHandler,
		});
	}

	async bindEvent(event: string, handlerUrl: string): Promise<any> {
		return this.restCall('event.bind', {
			event,
			handler: handlerUrl,
		});
	}

	/**
	 * Список зарегистрированных обработчиков событий (подписок на вебхуки).
	 * @see https://apidocs.bitrix24.ru/api-reference/events/event-get.html
	 */
	async getEventHandlers(): Promise<Array<{ event: string; handler: string; auth_type?: number }>> {
		const result = await this.restCall<any>('event.get');
		return Array.isArray(result) ? result : [];
	}

	/**
	 * Удалить подписку на событие (обработчик вебхука).
	 * @param event — имя события, например ONCRMDEALUPDATE
	 * @param handler — полный URL обработчика, как при event.bind
	 * @see https://apidocs.bitrix24.ru/api-reference/events/event-unbind.html
	 */
	async unbindEvent(event: string, handler: string): Promise<boolean> {
		const result = await this.restCall<boolean>('event.unbind', { event, handler });
		return result === true;
	}

	/**
	 * Возвращает пользователя Bitrix24, от имени которого выполняются REST-запросы (владелец токена).
	 */
	async getCurrentUser(): Promise<{ ID: string; NAME?: string; LAST_NAME?: string; EMAIL?: string } | null> {
		try {
			const u = await this.restCall<any>('user.current');
			return u && u.ID != null ? { ID: String(u.ID), NAME: u.NAME, LAST_NAME: u.LAST_NAME, EMAIL: u.EMAIL } : null;
		} catch {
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

		if (data.error === 'insufficient_scope') {
			this.logger.error(
				`Bitrix24 API error: insufficient_scope - Токен не имеет достаточных прав доступа. ` +
					`После обновления прав доступа в настройках OAuth приложения Bitrix24 необходимо переполучить токен. ` +
					`Используйте endpoint /integrations/bitrix24/oauth для повторной авторизации. ` +
					`Refresh token не поможет, так как он был выдан со старыми правами.`,
			);
			throw new Error(
				`INSUFFICIENT_SCOPE: Токен не имеет достаточных прав. Необходимо переполучить токен через OAuth авторизацию после обновления прав доступа.`,
			);
		}

		if (data.error === 'QUERY_LIMIT_EXCEEDED') {
			this.logger.warn('Bitrix24 rate limit exceeded, will retry later...');
			throw new Error('QUERY_LIMIT_EXCEEDED');
		}

		throw new Error(`Bitrix24 API error: ${data.error} - ${data.error_description || ''}`);
	}
}
