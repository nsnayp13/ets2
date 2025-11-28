import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	AccountEntity,
	BitrixService,
	CallEntity,
	ContactPhoneEntity,
	UserEntity,
} from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import { BITRIX_JOBS, BULL_QUEUES } from '@ets/config';
import * as fs from 'fs';
import * as path from 'path';

@Processor(BULL_QUEUES.BITRIX, {
	limiter: {
		max: 1,
		duration: 2000,
	},
})
export class BitrixProcessor extends WorkerHost {
	private logger = new Logger(BitrixProcessor.name);

	constructor(
		private em: EntityManager,
		private bitrixService: BitrixService,
	) {
		super();
	}

	async process(job: Job): Promise<any> {
		this.logger.debug(`Processing Bitrix24 job: ${job.name}`);

		switch (job.name) {
			case BITRIX_JOBS.SYNC_USERS:
				return await this.syncUsers(job.data);
			case BITRIX_JOBS.WEBHOOK_EVENT:
				return await this.handleWebhookEvent(job.data);
			case BITRIX_JOBS.CREATE_LEAD_FROM_REGISTRATION:
				return await this.createLeadFromRegistration(job.data);
			case BITRIX_JOBS.CREATE_DEAL_FROM_MANGO_CALL:
				return await this.createDealFromMangoCall(job.data);
			case BITRIX_JOBS.CREATE_DEAL_FROM_CALLBACK_REQUEST:
				return await this.createDealFromCallbackRequest(job.data);
			default:
				this.logger.warn(`Unknown job name: ${job.name}`);
				return null;
		}
	}

	/**
	 * Синхронизирует всех пользователей без bitrixId с Bitrix24
	 */
	@CreateRequestContext()
	private async syncUsers(_data: any): Promise<void> {
		try {
			this.logger.log('Starting Bitrix24 users sync...');

			// Получаем всех пользователей без bitrixId
			const usersWithoutBitrixId = await this.em.getRepository(UserEntity).find({
				bitrixId: null,
				email: { $ne: null },
			});

			this.logger.log(`Found ${usersWithoutBitrixId.length} users without bitrixId`);

			if (usersWithoutBitrixId.length === 0) {
				this.logger.log('No users to sync');
				return;
			}

			let syncedCount = 0;
			let skippedCount = 0;
			let errorCount = 0;

			// Синхронизируем каждого пользователя
			for (const user of usersWithoutBitrixId) {
				try {
					if (user.bitrixId) {
						this.logger.debug(
							`User ${user.id} already has bitrixId ${user.bitrixId}, skipping`,
						);
						skippedCount++;
						continue;
					}

					const bitrixUser = await this.bitrixService.getUserByEmail(user.email);
					if (!bitrixUser) {
						this.logger.log(`User with email ${user.email} not found in Bitrix24`);
						skippedCount++;
						continue;
					}

					user.bitrixId = Number(bitrixUser.id);
					await this.em.persistAndFlush(user);

					this.logger.log(
						`Successfully synced user ${user.id} (email: ${user.email}) with Bitrix24 ID ${bitrixUser.id}`,
					);
					syncedCount++;
				} catch (error) {
					this.logger.error(
						`Error syncing user ${user.id} by email ${user.email}:`,
						error,
					);
					errorCount++;
					// Продолжаем обработку остальных пользователей даже при ошибке
				}
			}

			this.logger.log(
				`Bitrix24 users sync completed. Synced: ${syncedCount}, Skipped: ${skippedCount}, Errors: ${errorCount}`,
			);
		} catch (error) {
			this.logger.error('Error in syncUsers:', error);
			throw error;
		}
	}

	/**
	 * Обрабатывает webhook события от Bitrix24
	 */
	@CreateRequestContext()
	private async handleWebhookEvent(eventData: any): Promise<void> {
		try {
			this.logger.log('Processing webhook event:', JSON.stringify(eventData, null, 2));

			const event = eventData.event;
			const data = eventData.data;

			// Обрабатываем только события пользователей
			if (event === 'ONUSERADD' || event === 'ONUSERUPDATE') {
				const userId = data?.FIELDS?.ID || data?.ID;
				const email = data?.FIELDS?.EMAIL;

				this.logger.log(`User event: ${event}, ID: ${userId}, Email: ${email}`);

				if (!email) {
					this.logger.warn(`No email in webhook event for user ${userId}`);
					return;
				}

				// Находим пользователя по email
				const user = await this.em.getRepository(UserEntity).findOne({ email });
				if (!user) {
					this.logger.log(`User with email ${email} not found in local database`);
					return;
				}

				// Обновляем bitrixId если его нет или он изменился
				if (!user.bitrixId || user.bitrixId !== userId) {
					user.bitrixId = userId;
					await this.em.persistAndFlush(user);

					this.logger.log(
						`Updated bitrixId for user ${user.id} (email: ${email}) to ${userId} via webhook`,
					);
				}
			} else {
				this.logger.log(`Event ${event} is not a user event, skipping`);
			}
		} catch (error) {
			this.logger.error('Error handling webhook event:', error);
			throw error;
		}
	}

	/**
	 * Создает сделку в Битрикс24 из регистрации на сайте с категорией 1
	 */
	@CreateRequestContext()
	private async createLeadFromRegistration(data: { accountId: number }): Promise<void> {
		const { accountId } = data;

		try {
			this.logger.log(`Creating Bitrix24 deal for account ${accountId}`);

			// Получаем данные аккаунта из БД с populate branch
			const account = await this.em.getRepository(AccountEntity).findOne(accountId, {
				populate: ['branch'],
			});
			if (!account) {
				this.logger.warn(`Account ${accountId} not found`);
				return;
			}

			// Извлекаем email и phone из аккаунта
			const email = account.email;
			const phone = account.phone;

			// Ищем или создаем контакт в Битрикс24
			let contactId: string | null = null;

			if (phone) {
				// Ищем контакт по телефону
				const existingContact = await this.bitrixService.findContactByPhone(phone);
				if (existingContact) {
					contactId = existingContact.id;
					this.logger.log(`Found existing contact ${contactId} for phone ${phone}`);
				} else {
					// Если контакт не найден - создаем новый
					this.logger.log(`Creating new contact for phone ${phone}`);

					const contactFields: any = {
						PHONE: [{ VALUE: phone, VALUE_TYPE: 'WORK' }],
					};

					// Добавляем email если есть
					if (email) {
						contactFields.EMAIL = [{ VALUE: email, VALUE_TYPE: 'WORK' }];
					}

					// Добавляем имя из email или телефона
					contactFields.NAME = email || phone || `Контакт ${accountId}`;

					const contactResult = await this.bitrixService.createContact({
						fields: contactFields,
					});

					if (contactResult && contactResult.result) {
						contactId = String(contactResult.result);
						this.logger.log(
							`Successfully created contact ${contactId} for phone ${phone}`,
						);
					} else {
						this.logger.warn(`Failed to create contact for phone ${phone}`);
					}
				}
			}

			// Формируем данные для сделки в Битрикс24
			const dealFields: any = {
				TITLE: `Регистрация на сайте - ${email || phone || `ID: ${accountId}`}`,
				CATEGORY_ID: 1, // Категория сделки - 1 (kanban категория)
				STAGE_ID: 'NEW', // Статус - новый
			};

			// Привязываем контакт к сделке если он найден или создан
			if (contactId) {
				dealFields.CONTACT_ID = contactId;
			}

			// Добавляем email если есть
			if (email) {
				dealFields.EMAIL = [{ VALUE: email, VALUE_TYPE: 'WORK' }];
			}

			// Добавляем телефон если есть
			if (phone) {
				dealFields.PHONE = [{ VALUE: phone, VALUE_TYPE: 'WORK' }];
			}

			// Формируем комментарий с информацией о регистрации
			const commentParts = [`Регистрация на сайте. ID аккаунта: ${accountId}`];

			// Добавляем телефон в комментарий
			if (phone) {
				commentParts.push(`Телефон: ${phone}`);
			}

			// Добавляем branch.title в комментарий
			if (account.branch?.title) {
				commentParts.push(`Филиал: ${account.branch.title}`);
			}

			dealFields.COMMENTS = commentParts.join('. ');

			// Создаем сделку в Битрикс24
			// Оборачиваем в fields для соответствия формату Битрикс24 API
			const result = await this.bitrixService.createDeal({ fields: dealFields });

			if (result && result.result) {
				this.logger.log(
					`Successfully created Bitrix24 deal ${result.result} (category 1) for account ${accountId}${contactId ? ` with contact ${contactId}` : ''}`,
				);
			} else {
				this.logger.warn(
					`Bitrix24 deal creation returned unexpected result for account ${accountId}:`,
					result,
				);
			}
		} catch (error) {
			this.logger.error(`Error creating Bitrix24 deal for account ${accountId}:`, error);
			throw error;
		}
	}

	/**
	 * Форматирует номер телефона
	 */
	private formatPhoneNumber(str: string): string {
		if (!str) return str;

		// Удаляем все нецифровые символы
		const cleaned = str.replace(/\D/g, '');

		// Обрабатываем номера в формате 8...
		if (cleaned.startsWith('8') && cleaned.length === 11) {
			return '7' + cleaned.slice(1);
		}

		// Обрабатываем номера без кода страны
		if (cleaned.length === 10) {
			return '7' + cleaned;
		}

		// Для номеров, которые уже в международном формате
		if (cleaned.startsWith('7') && cleaned.length === 11) {
			return cleaned;
		}

		// Для других случаев (например, номера с кодом другой страны)
		return cleaned;
	}

	/**
	 * Проверяет наличие номера телефона в БД (AccountEntity.phone и ContactPhoneEntity.phoneNumber)
	 */
	private async isPhoneInDatabase(phone: string): Promise<boolean> {
		// Проверяем в AccountEntity
		const account = await this.em.getRepository(AccountEntity).findOne({ phone });
		if (account) {
			return true;
		}

		// Проверяем в ContactPhoneEntity
		const contactPhone = await this.em.getRepository(ContactPhoneEntity).findOne({
			phoneNumber: phone,
		});
		return !!contactPhone;
	}

	/**
	 * Создает сделку в Битрикс24 из звонка Mango
	 */
	@CreateRequestContext()
	private async createDealFromMangoCall(data: Record<string, string>): Promise<void> {
		try {
			this.logger.log(`Creating Bitrix24 deal for Mango call: ${data.callId || 'unknown'}`);

			// Получаем номер телефона из данных webhook (callerNumber или number)
			const phoneRaw = data.callerNumber || data.number;
			if (!phoneRaw) {
				this.logger.warn('No phone number in Mango webhook data');
				return;
			}

			// Форматируем номер телефона
			const phone = this.formatPhoneNumber(phoneRaw);
			this.logger.log(`Phone ${phone}`);
			// Ищем последний звонок по callerNumber за последний час
			const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
			const callEntity = await this.em.getRepository(CallEntity).findOne(
				{
					phoneNumber: phone,
					dateCreate: { $gte: oneDayAgo },
				},
				{
					populate: ['user'],
					orderBy: { dateCreate: 'DESC' },
				},
			);
			this.logger.log(`CallEntityId ${callEntity?.id}`);
			let assignedById: number | null = null;
			if (callEntity?.user?.bitrixId) {
				assignedById = callEntity.user.bitrixId;
				this.logger.log(
					`Found call entity with user bitrixId: ${assignedById} for phone ${phone}`,
				);
			}

			// Проверяем наличие номера в БД (ContactPhoneEntity)
			const isInDatabase = await this.isPhoneInDatabase(phone);
			this.logger.debug(`Phone ${phone} is in database: ${isInDatabase}`);

			// Если номер есть в БД - ничего не делаем в Bitrix
			if (isInDatabase) {
				this.logger.log(
					`Phone ${phone} is in database (ContactPhoneEntity), skipping Bitrix operations`,
				);
				return;
			}

			// Номера нет в БД - работаем с Bitrix
			this.logger.log(`Phone ${phone} not in database, processing in Bitrix...`);

			// Ищем контакт в Bitrix
			let contactId: string | null = null;
			const existingContact = await this.bitrixService.findContactByPhone(phone);
			if (existingContact) {
				contactId = existingContact.id;
				this.logger.log(`Found existing Bitrix contact: ${contactId}`);
			} else {
				// Создаем новый контакт в Bitrix
				this.logger.log(`Creating new Bitrix contact for phone: ${phone}`);
				const contactFields = {
					PHONE: [{ VALUE: phone, VALUE_TYPE: 'WORK' }],
					NAME: `Клиент ${phone}`,
				};
				const createResult = await this.bitrixService.createContact({
					fields: contactFields,
				});
				if (createResult && createResult.result) {
					contactId = String(createResult.result);
					this.logger.log(`Created new Bitrix contact: ${contactId}`);
				} else {
					this.logger.warn(`Failed to create Bitrix contact for phone: ${phone}`);
					// Если не удалось создать контакт, прекращаем обработку
					return;
				}
			}

			// Формируем данные для сделки в Битрикс24
			const dealFields: any = {
				TITLE: `Звонок манго - ${phone}`,
				CATEGORY_ID: 1, // Категория сделки - 1 (kanban категория)
				STAGE_ID: 'NEW', // Статус - новый
				COMMENTS: `Звонок манго\n\n${JSON.stringify(data, null, 2)}`,
			};

			// Добавляем телефон в сделку
			dealFields.PHONE = [{ VALUE: phone, VALUE_TYPE: 'WORK' }];

			// Привязываем контакт к сделке
			dealFields.CONTACT_ID = contactId;

			// Если найден ответственный, добавляем его
			if (assignedById) {
				dealFields.ASSIGNED_BY_ID = assignedById;
				this.logger.log(`Setting assigned by ID: ${assignedById}`);
			}

			// Создаем сделку в Битрикс24
			const result = await this.bitrixService.createDeal({ fields: dealFields });

			if (result && result.result) {
				const dealId = result.result;
				this.logger.log(
					`Successfully created Bitrix24 deal ${dealId} for Mango call ${data.callId || phone} with contact ${contactId}`,
				);

				// Загружаем запись разговора к контакту и сделке (если есть)
				if (callEntity?.linkRecord && contactId) {
					this.logger.log(
						`Uploading call record to contact and deal. linkRecord: ${callEntity.linkRecord}, contactId: ${contactId}, dealId: ${dealId}`,
					);
					await this.uploadCallRecordToBitrix(callEntity.linkRecord, contactId, dealId);
				} else {
					this.logger.log(
						`No call record to upload. linkRecord: ${callEntity?.linkRecord || 'none'}, contactId: ${contactId || 'none'}`,
					);
				}
			} else {
				this.logger.warn(
					`Bitrix24 deal creation returned unexpected result for Mango call ${data.callId || phone}:`,
					result,
				);
			}
		} catch (error) {
			this.logger.error(`Error creating Bitrix24 deal for Mango call:`, error);
			throw error;
		}
	}

	/**
	 * Загружает запись звонка в Битрикс24 и привязывает к контакту и сделке
	 */
	private async uploadCallRecordToBitrix(
		linkRecord: string,
		contactId: string,
		dealId?: number,
	): Promise<void> {
		try {
			this.logger.log(
				`[UPLOAD_CALL_RECORD] Starting upload process. linkRecord: ${linkRecord}, contactId: ${contactId}, dealId: ${dealId || 'none'}`,
			);

			// Формируем полный путь к файлу и пробуем альтернативные варианты
			const filePath = this.findCallRecordFile(linkRecord);
			if (!filePath) {
				this.logger.warn(
					`[UPLOAD_CALL_RECORD] File not found after trying all path variants. Original linkRecord: ${linkRecord}`,
				);
				return;
			}
			this.logger.log(`[UPLOAD_CALL_RECORD] Found file at: ${filePath}`);

			// Получаем информацию о файле
			const fileStats = fs.statSync(filePath);
			this.logger.log(
				`[UPLOAD_CALL_RECORD] File exists. Size: ${fileStats.size} bytes, Modified: ${fileStats.mtime}`,
			);

			// Проверяем, что файл не пустой
			if (!fileStats.size || fileStats.size === 0) {
				this.logger.warn(`[UPLOAD_CALL_RECORD] File is empty (size = 0): ${filePath}`);
				return;
			}

			// Проверяем, что файл доступен для чтения
			try {
				fs.accessSync(filePath, fs.constants.R_OK);
			} catch (error) {
				this.logger.error(`[UPLOAD_CALL_RECORD] File is not readable: ${filePath}`, error);
				return;
			}

			// Читаем файл
			const fileBuffer = fs.readFileSync(filePath);
			const fileName = path.basename(filePath);

			// Проверяем, что размер буфера соответствует размеру файла
			if (fileBuffer.length !== fileStats.size) {
				this.logger.warn(
					`[UPLOAD_CALL_RECORD] Buffer size (${fileBuffer.length}) does not match file size (${fileStats.size}): ${filePath}`,
				);
			}

			this.logger.log(
				`[UPLOAD_CALL_RECORD] File read successfully: ${fileName}, buffer size: ${fileBuffer.length} bytes`,
			);

			// Загружаем файл в Битрикс через API
			this.logger.log(`[UPLOAD_CALL_RECORD] Uploading file to Bitrix24...`);
			const uploadResult = await this.bitrixService.uploadFile(fileBuffer, fileName);

			if (uploadResult && uploadResult.id) {
				this.logger.log(
					`[UPLOAD_CALL_RECORD] File uploaded successfully. FileId: ${uploadResult.id}`,
				);

				// В Bitrix24 API метод crm.timeline.comment.add добавляет комментарий с файлом
				// в timeline конкретной сущности (контакта или сделки).
				// Чтобы файл был виден и в истории контакта, и в истории сделки,
				// нужно вызвать метод дважды - отдельно для каждой сущности.

				// Добавляем файл в timeline контакта (история контакта)
				try {
					this.logger.log(`[UPLOAD_CALL_RECORD] Adding file to contact timeline...`);
					await this.bitrixService.addTimelineComment(
						'contact',
						contactId,
						`Запись разговора: ${fileName}`,
						uploadResult.id,
					);
					this.logger.log(
						`[UPLOAD_CALL_RECORD] File added to contact timeline successfully`,
					);
				} catch (error) {
					this.logger.error(
						`[UPLOAD_CALL_RECORD] Error adding file to contact timeline:`,
						error,
					);
				}

				// Добавляем файл в timeline сделки (история сделки), если сделка создана
				if (dealId) {
					try {
						this.logger.log(`[UPLOAD_CALL_RECORD] Adding file to deal timeline...`);
						await this.bitrixService.addTimelineComment(
							'deal',
							String(dealId),
							`Запись разговора: ${fileName}`,
							uploadResult.id,
						);
						this.logger.log(
							`[UPLOAD_CALL_RECORD] File added to deal timeline successfully`,
						);
					} catch (error) {
						this.logger.error(
							`[UPLOAD_CALL_RECORD] Error adding file to deal timeline:`,
							error,
						);
					}
				}

				this.logger.log(
					`[UPLOAD_CALL_RECORD] Successfully completed. FileId: ${uploadResult.id}, ContactId: ${contactId}, DealId: ${dealId || 'none'}`,
				);
			} else {
				this.logger.warn(
					`[UPLOAD_CALL_RECORD] Failed to upload file. Upload result: ${JSON.stringify(uploadResult)}`,
				);
			}
		} catch (error) {
			this.logger.error(`[UPLOAD_CALL_RECORD] Error in upload process:`, error);
			// Не пробрасываем ошибку, чтобы не сломать создание сделки
		}
	}

	/**
	 * Создает сделку в Битрикс24 из заказа обратного звонка (ext 705)
	 */
	@CreateRequestContext()
	private async createDealFromCallbackRequest(data: {
		phone: string;
		callId?: string;
		ext?: number;
		incoming?: boolean;
		duration?: number;
		dateCreate?: string;
		payload?: any;
	}): Promise<void> {
		try {
			const { phone, callId } = data;
			this.logger.log(`Creating Bitrix24 deal for callback request: ${callId || phone}`);

			if (!phone) {
				this.logger.warn('No phone number in callback request data');
				return;
			}

			// Форматируем номер телефона
			const formattedPhone = this.formatPhoneNumber(phone);

			// Проверяем наличие номера в БД
			const isInDatabase = await this.isPhoneInDatabase(formattedPhone);
			this.logger.debug(`Phone ${formattedPhone} is in database: ${isInDatabase}`);

			// Если номера нет в БД, ищем или создаем контакт в Bitrix
			let contactId: string | null = null;
			if (!isInDatabase) {
				this.logger.log(`Phone ${formattedPhone} not in database, searching in Bitrix...`);

				// Ищем контакт в Bitrix
				const existingContact = await this.bitrixService.findContactByPhone(formattedPhone);
				if (existingContact) {
					contactId = existingContact.id;
					this.logger.log(`Found existing Bitrix contact: ${contactId}`);
				} else {
					// Создаем новый контакт в Bitrix
					this.logger.log(`Creating new Bitrix contact for phone: ${formattedPhone}`);
					const contactFields = {
						PHONE: [{ VALUE: formattedPhone, VALUE_TYPE: 'WORK' }],
						NAME: `Клиент ${formattedPhone}`,
					};
					const createResult = await this.bitrixService.createContact({
						fields: contactFields,
					});
					if (createResult && createResult.result) {
						contactId = String(createResult.result);
						this.logger.log(`Created new Bitrix contact: ${contactId}`);
					} else {
						this.logger.warn(
							`Failed to create Bitrix contact for phone: ${formattedPhone}`,
						);
					}
				}
			}

			// Формируем данные для сделки в Битрикс24
			const dealFields: any = {
				TITLE: `Заказ обратного звонка - ${formattedPhone}`,
				CATEGORY_ID: 1, // Категория сделки - 1 (kanban категория)
				STAGE_ID: 'NEW', // Статус - новый
				COMMENTS: `Заказ обратного звонка\n\n${JSON.stringify(data, null, 2)}`,
			};

			// Добавляем телефон в сделку
			dealFields.PHONE = [{ VALUE: formattedPhone, VALUE_TYPE: 'WORK' }];

			// Если есть контакт, связываем его со сделкой
			if (contactId) {
				dealFields.CONTACT_ID = contactId;
			}

			// Создаем сделку в Битрикс24
			const result = await this.bitrixService.createDeal({ fields: dealFields });

			if (result && result.result) {
				this.logger.log(
					`Successfully created Bitrix24 deal ${result.result} for callback request ${callId || formattedPhone}`,
				);
			} else {
				this.logger.warn(
					`Bitrix24 deal creation returned unexpected result for callback request ${callId || formattedPhone}:`,
					result,
				);
			}
		} catch (error) {
			this.logger.error(`Error creating Bitrix24 deal for callback request:`, error);
			throw error;
		}
	}

	/**
	 * Ищет файл записи звонка, пробуя разные варианты путей
	 *
	 * Реальные URL показывают:
	 * - Asterisk: https://siteapi.etsgroup.ru/call_records/2025/11/28/in-...wav
	 *   В БД: 2025/11/28/in-...wav (без префикса)
	 *   Возможные пути на диске:
	 *     - nas/call_records/2025/11/28/in-...wav
	 *     - nas/media/call_records/2025/11/28/in-...wav
	 *
	 * - Megafon: https://siteapi.etsgroup.ru/call_records/media/callrecords/2025/11/28/091433_303_79324712919.mp3
	 *   В БД: media/callrecords/2025/11/28/091433_303_79324712919.mp3
	 *   Путь на диске: nas/media/callrecords/2025/11/28/091433_303_79324712919.mp3
	 */
	private findCallRecordFile(linkRecord: string): string | null {
		const cleanPath = linkRecord.startsWith('/') ? linkRecord.slice(1) : linkRecord;
		const baseDir = path.resolve(process.cwd(), 'nas');

		// Варианты путей для проверки
		const pathVariants: string[] = [];

		// Если путь начинается с media/, значит это Megafon
		if (cleanPath.startsWith('media/')) {
			// nas/media/callrecords/...
			pathVariants.push(path.resolve(baseDir, cleanPath));
		} else if (/^\d{4}\//.test(cleanPath)) {
			// Asterisk: путь начинается с года
			// Вариант 1: nas/call_records/YYYY/MM/DD/...
			pathVariants.push(path.resolve(baseDir, 'call_records', cleanPath));
			// Вариант 2: nas/media/call_records/YYYY/MM/DD/...
			pathVariants.push(path.resolve(baseDir, 'media', 'call_records', cleanPath));
		} else if (cleanPath.startsWith('call_records/')) {
			// Если уже есть префикс call_records/
			pathVariants.push(path.resolve(baseDir, cleanPath));
			// Также пробуем с media/
			const withoutPrefix = cleanPath.replace(/^call_records\//, '');
			pathVariants.push(path.resolve(baseDir, 'media', 'call_records', withoutPrefix));
		} else {
			// По умолчанию пробуем разные варианты
			pathVariants.push(path.resolve(baseDir, 'media', cleanPath));
			pathVariants.push(path.resolve(baseDir, 'call_records', cleanPath));
			pathVariants.push(path.resolve(baseDir, 'media', 'call_records', cleanPath));
		}

		// Пробуем каждый вариант
		for (const variant of pathVariants) {
			if (fs.existsSync(variant)) {
				this.logger.debug(
					`[FIND_CALL_RECORD] Found file at variant: ${variant} (original: ${linkRecord})`,
				);
				return variant;
			}
		}

		// Логируем все попытки для отладки
		this.logger.debug(
			`[FIND_CALL_RECORD] Tried ${pathVariants.length} variants for ${linkRecord}:`,
		);
		pathVariants.forEach((variant, index) => {
			this.logger.debug(`[FIND_CALL_RECORD]   ${index + 1}. ${variant}`);
		});

		return null;
	}
}
