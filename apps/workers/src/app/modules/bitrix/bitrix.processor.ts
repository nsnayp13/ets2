import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	AccountEntity,
	BitrixService,
	CallEntity,
	CallProviderEntity,
	ContactPhoneEntity,
	UserEntity,
	UserExtEntity,
} from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	BITRIX_JOBS,
	BULL_QUEUES,
	MANGO_TO_BITRIX_FIELD_MAPPING,
	BitrixFieldType,
	BitrixDealCategory,
	FALLBACK_ACTIVE_STAGE_IDS,
	DEFAULT_NEW_DEAL_STAGE,
	UNLINKED_CALL_DEAL_TITLE,
} from '@ets/config';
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
				return await this.createDealFromMangoCall(job);
			case BITRIX_JOBS.CREATE_DEAL_FROM_CALLBACK_REQUEST:
				return await this.createDealFromCallbackRequest(job);
			case BITRIX_JOBS.PROCESS_UNLINKED_CALL:
				return await this.processUnlinkedCall(
					job.data.callId,
					job,
					job.data.webhookData || {},
				);
			default:
				this.logger.warn(`Unknown job name: ${job.name}`);
				return null;
		}
	}

	/**
	 * Синхронизирует всех пользователей с Bitrix24
	 * Обновляет phoneWork из поля Рабочий телефон (WORK_PHONE)
	 * Перепривязывает ext с providerId=3 по внутреннему телефону (UF_PHONE_INNER)
	 */
	@CreateRequestContext()
	private async syncUsers(_data: any): Promise<void> {
		try {
			this.logger.log('Starting Bitrix24 users sync...');

			// Получаем всех пользователей с email (включая тех, у кого уже есть bitrixId)
			const users = await this.em.getRepository(UserEntity).find({
				email: { $ne: null },
				active: true, // Только активные пользователи
			});

			this.logger.log(`Found ${users.length} users with email to sync`);

			if (users.length === 0) {
				this.logger.log('No users to sync');
				return;
			}

			// Получаем провайдер с id=3 (Asterisk)
			const provider3 = await this.em.getRepository(CallProviderEntity).findOne(3);
			if (!provider3) {
				this.logger.error('Provider with id=3 not found');
				return;
			}

			let syncedCount = 0;
			let skippedCount = 0;
			let errorCount = 0;
			let phoneUpdatedCount = 0;
			let extReassignedCount = 0;

			// Синхронизируем каждого пользователя
			for (const user of users) {
				try {
					// Получаем пользователя из Битрикс по email или bitrixId
					let bitrixUser;
					if (user.bitrixId) {
						bitrixUser = await this.bitrixService.getUserById(String(user.bitrixId));
					} else {
						bitrixUser = await this.bitrixService.getUserByEmail(user.email);
						if (bitrixUser) {
							user.bitrixId = Number(bitrixUser.id);
						}
					}

					if (!bitrixUser) {
						this.logger.log(`User with email ${user.email} not found in Bitrix24`);
						skippedCount++;
						continue;
					}

					// Обновляем phoneWork из поля Рабочий телефон (WORK_PHONE)
					// Очищаем номер до 11 цифр российского формата 79990002233
					// Если номер невалидный - записываем null
					// Записываем номер всегда, даже если он уже такой же (в Битриксе у нескольких пользователей может быть один номер)
					if (bitrixUser.phoneWork) {
						const formattedPhone = this.formatPhoneNumber(bitrixUser.phoneWork);
						user.phoneWork = formattedPhone;
						phoneUpdatedCount++;
						this.logger.log(
							`Updated phoneWork for user ${user.id} (email: ${user.email}) to ${formattedPhone ?? 'null'} (raw: ${bitrixUser.phoneWork})`,
						);
					}

					// Если есть внутренний телефон (UF_PHONE_INNER), ищем и перепривязываем ext с providerId=3
					if (bitrixUser.phoneInner) {
						const phoneInner = bitrixUser.phoneInner.trim();
						// Ищем ext с providerId=3, который соответствует этому внутреннему телефону
						const existingExt = await this.em.getRepository(UserExtEntity).findOne(
							{
								ext: phoneInner,
								provider: provider3,
							},
							{
								populate: ['user'],
							},
						);

						if (existingExt) {
							// Если ext связан с другим пользователем, перепривязываем его
							if (existingExt.user.id !== user.id) {
								const oldUserId = existingExt.user.id;
								existingExt.user = user;
								await this.em.persist(existingExt);
								extReassignedCount++;
								this.logger.log(
									`Reassigned ext ${phoneInner} (providerId=3) from user ${oldUserId} to user ${user.id}`,
								);
							}
						} else {
							// Если ext не существует, создаем новый
							const newExt = this.em.create(UserExtEntity, {
								user: user,
								provider: provider3,
								ext: phoneInner,
							});
							await this.em.persist(newExt);
							this.logger.log(
								`Created new ext ${phoneInner} (providerId=3) for user ${user.id}`,
							);
						}
					}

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
				`Bitrix24 users sync completed. Synced: ${syncedCount}, Skipped: ${skippedCount}, Errors: ${errorCount}, Phones updated: ${phoneUpdatedCount}, Exts reassigned: ${extReassignedCount}`,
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
	 * Форматирует номер телефона в российский формат 79990002233 (11 цифр)
	 * Возвращает null если номер не удаётся привести к валидному формату
	 */
	private formatPhoneNumber(str: string): string | null {
		if (!str) return null;

		// Удаляем все нецифровые символы
		const cleaned = str.replace(/\D/g, '');

		// Обрабатываем номера в формате 8...
		if (cleaned.startsWith('8') && cleaned.length === 11) {
			return '7' + cleaned.slice(1);
		}

		// Обрабатываем номера без кода страны (10 цифр, начинаются с 9)
		if (cleaned.length === 10 && cleaned.startsWith('9')) {
			return '7' + cleaned;
		}

		// Для номеров, которые уже в международном формате
		if (cleaned.startsWith('7') && cleaned.length === 11) {
			return cleaned;
		}

		// Номер не соответствует российскому формату - возвращаем null
		return null;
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
	 * Получает значение из source (строка или функция)
	 */
	private getSourceValue(
		source: string | ((data: Record<string, string>) => string | undefined),
		data: Record<string, string>,
	): string | undefined {
		if (typeof source === 'function') {
			return source(data);
		}
		return data[source];
	}

	/**
	 * Применяет маппинг полей Mango в поля Bitrix24
	 * @param data - данные из Mango webhook
	 * @param formatPhoneNumber - функция для форматирования номера телефона
	 * @returns объект с замапленными полями
	 */
	private applyMangoToBitrixMapping(
		data: Record<string, string>,
		formatPhoneNumber: (phone: string) => string | null,
	): Record<string, string | number | Array<{ VALUE: string; VALUE_TYPE: string }> | undefined> {
		const mappedFields: Record<
			string,
			string | number | Array<{ VALUE: string; VALUE_TYPE: string }> | undefined
		> = {};

		for (const [bitrixField, mapping] of Object.entries(MANGO_TO_BITRIX_FIELD_MAPPING)) {
			// Получаем значение из source
			const rawValue = this.getSourceValue(mapping.source, data);

			// Если значение не получено, используем defaultValue если он есть
			let value: string | number | undefined = rawValue;
			if (value === undefined || value === '') {
				if (mapping.defaultValue !== undefined) {
					value =
						typeof mapping.defaultValue === 'function'
							? mapping.defaultValue()
							: mapping.defaultValue;
				} else {
					continue; // Пропускаем поле, если нет значения и нет defaultValue
				}
			}

			// Обрабатываем в зависимости от типа поля
			switch (mapping.type) {
				case BitrixFieldType.NUMBER:
					mappedFields[bitrixField] = Number(value);
					break;

				case BitrixFieldType.PHONE_ARRAY:
					// Для PHONE_ARRAY форматируем номер и создаем массив объектов
					if (typeof value === 'string') {
						const formattedPhone = formatPhoneNumber(value);
						if (formattedPhone) {
							mappedFields[bitrixField] = [
								{ VALUE: formattedPhone, VALUE_TYPE: 'WORK' },
							];
						}
					}
					break;

				case BitrixFieldType.STRING:
				default:
					mappedFields[bitrixField] = String(value);
					break;
			}
		}

		return mappedFields;
	}

	/**
	 * Создает сделку в Битрикс24 из звонка Mango
	 */
	@CreateRequestContext()
	private async createDealFromMangoCall(job: Job): Promise<void> {
		const data = job.data as Record<string, string>;

		try {
			await job.log(`[НАЧАЛО] Обработка webhook от Mango`);
			await job.log(
				`[ДАННЫЕ] Получены данные: callId=${data.callId || 'НЕТ'}, callerNumber=${data.callerNumber || 'НЕТ'}, webhookType=${data.webhookType || 'НЕТ'}`,
			);
			await job.log(`[ДАННЫЕ] Полный JSON: ${JSON.stringify(data, null, 2)}`);

			this.logger.log(`Creating Bitrix24 deal for Mango call: ${data.callId || 'unknown'}`);

			// Получаем номер телефона из данных webhook (callerNumber или number)
			const phoneRaw = data.callerNumber || data.number;
			if (!phoneRaw) {
				await job.log(`[ОШИБКА] Отсутствует номер телефона в данных webhook`);
				this.logger.warn('No phone number in Mango webhook data');
				return;
			}

			// Форматируем номер телефона
			const phone = this.formatPhoneNumber(phoneRaw);
			if (!phone) {
				await job.log(`[ОШИБКА] Невалидный формат номера: ${phoneRaw}`);
				this.logger.warn(`Invalid phone number format: ${phoneRaw}`);
				return;
			}
			await job.log(`[ТЕЛЕФОН] Отформатирован: ${phoneRaw} → ${phone}`);
			this.logger.log(`Phone ${phone}`);

			// Ищем последний звонок по callerNumber за последний час
			await job.log(`[БД] Поиск звонка в БД по номеру ${phone} за последний час...`);
			const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000); // 1 час
			const callEntity = await this.em.getRepository(CallEntity).findOne(
				{
					phoneNumber: phone,
					dateCreate: { $gte: oneHourAgo },
				},
				{
					populate: ['user'],
					orderBy: { dateCreate: 'DESC' },
				},
			);

			if (callEntity) {
				await job.log(
					`[БД] Найден звонок: id=${callEntity.id}, user.bitrixId=${callEntity.user?.bitrixId || 'НЕТ'}, linkRecord=${callEntity.linkRecord ? 'ЕСТЬ' : 'НЕТ'}`,
				);
			} else {
				await job.log(`[БД] Звонок НЕ найден в БД`);
			}
			this.logger.log(`CallEntityId ${callEntity?.id}`);

			// Получаем ответственного из callEntity.user.bitrixId, fallback на 17
			let assignedById = 17;
			if (callEntity?.user?.bitrixId) {
				assignedById = callEntity.user.bitrixId;
				await job.log(`[ОТВЕТСТВЕННЫЙ] Найден bitrixId из звонка: ${assignedById}`);
				this.logger.log(
					`Found call entity with user bitrixId: ${assignedById} for phone ${phone}`,
				);
			} else {
				await job.log(
					`[ОТВЕТСТВЕННЫЙ] Не найден bitrixId, используется дефолтный: ${assignedById}`,
				);
				this.logger.log(`No user bitrixId found, using default: ${assignedById}`);
			}

			// Проверяем наличие номера в БД (ContactPhoneEntity и AccountEntity)
			await job.log(`[БД] Проверка номера ${phone} в ContactPhoneEntity и AccountEntity...`);
			const isInDatabase = await this.isPhoneInDatabase(phone);
			await job.log(
				`[БД] Номер связан с ContactPerson/Account: ${isInDatabase ? 'ДА' : 'НЕТ'}`,
			);
			this.logger.debug(`Phone ${phone} is in database: ${isInDatabase}`);

			// Если номер есть в БД - ничего не делаем в Bitrix
			if (isInDatabase) {
				await job.log(
					`[ПРОПУСК] Номер связан с ContactPerson или Account, операции с Bitrix пропускаются`,
				);
				this.logger.log(
					`Phone ${phone} is in database (ContactPerson/Account), skipping Bitrix operations`,
				);
				return;
			}

			// Номера нет в БД И есть CallEntity - делегируем обработку
			if (callEntity) {
				await job.log(
					`[BITRIX] Номер не связан с ContactPerson/Account, делегируем обработку...`,
				);
				this.logger.log(`Phone ${phone} not in database, processing as unlinked call`);

				// Вызываем метод обработки несвязанного звонка с данными webhook
				await this.processUnlinkedCall(callEntity.id, job, data);

				return;
			}

			// Если CallEntity не найден - продолжаем старую логику (для совместимости)
			await job.log(`[БД] CallEntity не найден, используем старую логику обработки...`);
			this.logger.log(
				`No CallEntity found for phone ${phone}, using legacy Bitrix processing`,
			);

			// Проверяем, не создавалась ли уже сделка для этого callId (дедупликация)
			const callId = data.callId;
			if (callId) {
				await job.log(`[ДЕДУПЛИКАЦИЯ] Проверка существующей сделки по callId=${callId}...`);
				const existingDeal = await this.bitrixService.findDealByMangoCallId(callId);

				if (existingDeal) {
					await job.log(
						`[ДЕДУПЛИКАЦИЯ] ✓ Сделка уже существует: dealId=${existingDeal}. Обновляем комментарий...`,
					);
					this.logger.log(
						`Deal already exists for Mango callId ${callId} (dealId: ${existingDeal}). Updating comments...`,
					);

					// Получаем текущую сделку
					await job.log(`[BITRIX] Получение данных сделки ${existingDeal}...`);
					const deal = await this.bitrixService.getDealById(existingDeal);

					if (deal) {
						await job.log(`[BITRIX] Данные сделки получены. Обновление комментария...`);
						// Обновляем комментарий, добавляя информацию о повторном webhook
						const newComment = `${deal.COMMENTS || ''}\n\n--- Повторный webhook (${new Date().toISOString()}) ---\n${JSON.stringify(data, null, 2)}`;
						await this.bitrixService.updateDeal(existingDeal, {
							fields: {
								COMMENTS: newComment,
							},
						});
						await job.log(
							`[BITRIX] ✓ Сделка ${existingDeal} обновлена с новым webhook`,
						);
						this.logger.log(
							`Updated deal ${existingDeal} with new webhook data for callId ${callId}`,
						);
					} else {
						await job.log(
							`[BITRIX] ✗ Не удалось получить данные сделки ${existingDeal}`,
						);
					}

					// Загружаем запись разговора, если она еще не загружена
					if (callEntity?.linkRecord && deal?.CONTACT_ID) {
						await job.log(`[ЗАПИСЬ] Загрузка записи звонка в существующую сделку...`);
						this.logger.log(
							`Uploading call record to existing deal. linkRecord: ${callEntity.linkRecord}, contactId: ${deal.CONTACT_ID}, assignedById: ${assignedById}`,
						);
						await this.uploadCallRecordToBitrix(
							callEntity,
							deal.CONTACT_ID,
							assignedById,
						);
						await job.log(`[ЗАПИСЬ] ✓ Запись звонка загружена`);
					}

					await job.log(`[ЗАВЕРШЕНО] Обработка завершена (дубликат обновлён)`);
					return;
				} else {
					await job.log(`[ДЕДУПЛИКАЦИЯ] ✓ Сделка не найдена, можно создавать новую`);
				}
			} else {
				await job.log(
					`[ДЕДУПЛИКАЦИЯ] ⚠ callId отсутствует, пропускаем проверку дубликатов`,
				);
			}

			// Ищем контакт в Bitrix
			await job.log(`[BITRIX] Поиск контакта по телефону ${phone}...`);
			let contactId: string | null = null;
			const existingContact = await this.bitrixService.findContactByPhone(phone);

			if (existingContact) {
				contactId = existingContact.id;
				await job.log(`[BITRIX] ✓ Найден существующий контакт: ID=${contactId}`);
				this.logger.log(`Found existing Bitrix contact: ${contactId}`);
			} else {
				// Создаем новый контакт в Bitrix
				await job.log(`[BITRIX] Контакт не найден. Создание нового контакта...`);
				this.logger.log(`Creating new Bitrix contact for phone: ${phone}`);

				const contactFields: any = {
					PHONE: [{ VALUE: phone, VALUE_TYPE: 'WORK' }],
					NAME: `Клиент ${phone}`,
				};

				// Ставим ответственного на контакт, если есть
				if (assignedById) {
					contactFields.ASSIGNED_BY_ID = assignedById;
					await job.log(`[BITRIX] Ответственный для нового контакта: ${assignedById}`);
					this.logger.log(`Setting contact assigned by ID: ${assignedById}`);
				}

				await job.log(`[BITRIX] Отправка запроса на создание контакта в Bitrix...`);
				await job.log(
					`[BITRIX API] crm.contact.add - Данные для Postman:\n${JSON.stringify({ fields: contactFields }, null, 2)}`,
				);
				const createResult = await this.bitrixService.createContact({
					fields: contactFields,
				});

				if (createResult && createResult.result) {
					contactId = String(createResult.result);
					await job.log(
						`[BITRIX] ✓ Создан новый контакт: ID=${contactId}, ответственный=${assignedById || 'не указан'}`,
					);
					this.logger.log(
						`Created new Bitrix contact: ${contactId} with assigned by ID: ${assignedById || 'none'}`,
					);
				} else {
					await job.log(
						`[BITRIX] ✗ Не удалось создать контакт. Ответ: ${JSON.stringify(createResult)}`,
					);
					this.logger.warn(`Failed to create Bitrix contact for phone: ${phone}`);
					// Если не удалось создать контакт, прекращаем обработку
					return;
				}
			}

			// Применяем маппинг полей Mango в поля Bitrix24
			await job.log(`[МАППИНГ] Применение маппинга полей Mango → Bitrix...`);
			const mappedFields = this.applyMangoToBitrixMapping(
				data,
				this.formatPhoneNumber.bind(this),
			);
			await job.log(`[МАППИНГ] ✓ Замапплено полей: ${Object.keys(mappedFields).length}`);

			// Формируем данные для сделки в Битрикс24
			const dealFields: any = {
				...mappedFields,
				STAGE_ID: 'NEW', // Статус - новый
				COMMENTS: `Звонок манго\n\n${JSON.stringify(data, null, 2)}`,
			};

			// TITLE: если не заполнен через маппинг, используем fallback
			if (!dealFields.TITLE) {
				dealFields.TITLE = `Звонок манго - ${phone}`;
			}

			// CATEGORY_ID: если не заполнен через маппинг, используем значение по умолчанию
			if (!dealFields.CATEGORY_ID) {
				dealFields.CATEGORY_ID = 1; // Категория сделки - 1 (kanban категория)
			}

			// PHONE: если не заполнен через маппинг (например, если callerNumber был невалидным), используем отформатированный phone
			if (!dealFields.PHONE) {
				dealFields.PHONE = [{ VALUE: phone, VALUE_TYPE: 'WORK' }];
			}

			// Привязываем контакт к сделке
			dealFields.CONTACT_ID = contactId;

			// Если найден ответственный, добавляем его
			if (assignedById) {
				dealFields.ASSIGNED_BY_ID = assignedById;
				this.logger.log(`Setting assigned by ID: ${assignedById}`);
			}

			await job.log(
				`[BITRIX] Создание сделки в Bitrix. Поля: TITLE="${dealFields.TITLE}", CONTACT_ID=${contactId}, ASSIGNED_BY_ID=${assignedById}, CATEGORY_ID=${dealFields.CATEGORY_ID}`,
			);
			await job.log(`[BITRIX] Отправка запроса на создание сделки...`);
			await job.log(
				`[BITRIX API] crm.deal.add - Данные для Postman:\n${JSON.stringify({ fields: dealFields }, null, 2)}`,
			);

			// Создаем сделку в Битрикс24
			const result = await this.bitrixService.createDeal({ fields: dealFields });

			if (result && result.result) {
				const dealId = result.result;
				await job.log(
					`[BITRIX] ✓✓✓ Сделка успешно создана! dealId=${dealId}, callId=${data.callId || 'НЕТ'}, contactId=${contactId}`,
				);
				this.logger.log(
					`Successfully created Bitrix24 deal ${dealId} for Mango call ${data.callId || phone} with contact ${contactId}`,
				);

				// Загружаем запись разговора к контакту (он автоматически отобразится в связанной сделке)
				if (callEntity?.linkRecord && contactId) {
					await job.log(`[ЗАПИСЬ] Загрузка записи звонка в контакт ${contactId}...`);
					await job.log(`[ЗАПИСЬ] linkRecord: ${callEntity.linkRecord}`);
					this.logger.log(
						`Uploading call record to contact. linkRecord: ${callEntity.linkRecord}, contactId: ${contactId}, assignedById: ${assignedById}`,
					);
					await this.uploadCallRecordToBitrix(callEntity, contactId, assignedById);
					await job.log(`[ЗАПИСЬ] ✓ Запись звонка загружена`);
				} else {
					await job.log(
						`[ЗАПИСЬ] Запись не загружена. linkRecord=${callEntity?.linkRecord || 'НЕТ'}, contactId=${contactId || 'НЕТ'}`,
					);
					this.logger.log(
						`No call record to upload. linkRecord: ${callEntity?.linkRecord || 'none'}, contactId: ${contactId || 'none'}`,
					);
				}

				await job.log(
					`[ЗАВЕРШЕНО] ✓✓✓ Обработка успешно завершена! Создана новая сделка ${dealId}`,
				);
			} else {
				await job.log(
					`[BITRIX] ✗✗✗ Неожиданный ответ при создании сделки: ${JSON.stringify(result)}`,
				);
				this.logger.warn(
					`Bitrix24 deal creation returned unexpected result for Mango call ${data.callId || phone}:`,
					result,
				);
			}
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : String(error);
			const errorStack = error instanceof Error ? error.stack : '';
			await job.log(`[ОШИБКА] ✗✗✗ Критическая ошибка при обработке webhook: ${errorMessage}`);
			await job.log(`[ОШИБКА] Stack trace: ${errorStack}`);
			this.logger.error(`Error creating Bitrix24 deal for Mango call:`, error);
			throw error;
		}
	}

	/**
	 * Загружает запись звонка в Битрикс24 и привязывает к контакту
	 * Создает активность типа "Звонок" с прикрепленной записью
	 * Звонок автоматически отобразится в связанной сделке через связь контакта
	 */
	private async uploadCallRecordToBitrix(
		callEntity: CallEntity,
		contactId: string,
		assignedById: number,
	): Promise<void> {
		try {
			const linkRecord = callEntity.linkRecord;
			if (!linkRecord) {
				this.logger.warn(`[UPLOAD_CALL_RECORD] No linkRecord in callEntity`);
				return;
			}

			this.logger.log(
				`[UPLOAD_CALL_RECORD] Starting upload process. linkRecord: ${linkRecord}, contactId: ${contactId}, assignedById: ${assignedById}`,
			);

			// Формируем полный путь к файлу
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

			// Читаем файл в buffer для отправки в Bitrix24
			const fileBuffer = fs.readFileSync(filePath);
			this.logger.log(
				`[UPLOAD_CALL_RECORD] File read into buffer, size: ${fileBuffer.length} bytes`,
			);

			// Получаем номер телефона из callEntity, если есть
			const phoneNumber = callEntity.phoneNumber || undefined;

			// Получаем длительность звонка из callEntity
			const callDuration = callEntity.duration || undefined;

			// Получаем incoming из callEntity (направление звонка)
			const incoming = callEntity.incoming;

			// Используем assignedById как ответственного за звонок (уже с fallback на 17)
			const bitrixUserId = assignedById;

			const fileName = path.basename(linkRecord);

			this.logger.log(
				`[UPLOAD_CALL_RECORD] Call params: phone=${phoneNumber}, duration=${callDuration}, bitrixUserId=${bitrixUserId}, incoming=${incoming}`,
			);

			// Создаем активность "Звонок" для контакта
			// Звонок автоматически отобразится в связанной сделке через связь контакта
			try {
				this.logger.log(`[UPLOAD_CALL_RECORD] Creating call activity for contact...`);
				await this.bitrixService.addCallActivity(
					'contact',
					contactId,
					`Запись разговора: ${fileName}`,
					fileBuffer,
					fileName,
					phoneNumber,
					callDuration,
					bitrixUserId,
					incoming,
				);
				this.logger.log(
					`[UPLOAD_CALL_RECORD] Call activity created for contact successfully`,
				);
			} catch (error) {
				this.logger.error(
					`[UPLOAD_CALL_RECORD] Error creating call activity for contact:`,
					error,
				);
			}

			this.logger.log(
				`[UPLOAD_CALL_RECORD] Successfully completed. ContactId: ${contactId}, AssignedById: ${bitrixUserId}`,
			);
		} catch (error) {
			this.logger.error(`[UPLOAD_CALL_RECORD] Error in upload process:`, error);
			// Не пробрасываем ошибку, чтобы не сломать создание сделки
		}
	}

	/**
	 * Создает сделку в Битрикс24 из заказа обратного звонка (ext 705)
	 * Работает аналогично createDealFromMangoCall
	 */
	@CreateRequestContext()
	private async createDealFromCallbackRequest(job: Job): Promise<void> {
		const data = job.data as {
			phone: string;
			callId?: string;
			ext?: number;
			incoming?: boolean;
			duration?: number;
			dateCreate?: string;
			payload?: any;
		};

		try {
			const { phone, callId } = data;

			await job.log(`[НАЧАЛО] Обработка обратного перезвона (callback)`);
			await job.log(
				`[ДАННЫЕ] Получены данные: callId=${callId || 'НЕТ'}, phone=${phone || 'НЕТ'}, ext=${data.ext || 'НЕТ'}`,
			);
			await job.log(`[ДАННЫЕ] Полный JSON: ${JSON.stringify(data, null, 2)}`);

			this.logger.log(`Creating Bitrix24 deal for callback request: ${callId || phone}`);

			if (!phone) {
				await job.log(`[ОШИБКА] Отсутствует номер телефона в данных`);
				this.logger.warn('No phone number in callback request data');
				return;
			}

			// Форматируем номер телефона
			const formattedPhone = this.formatPhoneNumber(phone);
			if (!formattedPhone) {
				await job.log(`[ОШИБКА] Невалидный формат номера: ${phone}`);
				this.logger.warn(`Invalid phone number format: ${phone}`);
				return;
			}
			await job.log(`[ТЕЛЕФОН] Отформатирован: ${phone} → ${formattedPhone}`);
			this.logger.log(`Phone ${formattedPhone}`);

			// Ищем звонок по callId или по phoneNumber и dateCreate
			let callEntity: CallEntity | null = null;
			if (callId) {
				await job.log(`[БД] Поиск звонка в БД по callId=${callId}...`);
				callEntity = await this.em.getRepository(CallEntity).findOne(
					{ id: callId },
					{
						populate: ['user'],
					},
				);
			} else if (data.dateCreate) {
				await job.log(
					`[БД] Поиск звонка в БД по номеру ${formattedPhone} и дате ${data.dateCreate} (±5 минут)...`,
				);
				const callDate = new Date(data.dateCreate);
				// Ищем звонок в диапазоне ±5 минут от указанной даты для более точного поиска
				const fiveMinutesBefore = new Date(callDate.getTime() - 5 * 60 * 1000);
				const fiveMinutesAfter = new Date(callDate.getTime() + 5 * 60 * 1000);
				callEntity = await this.em.getRepository(CallEntity).findOne(
					{
						phoneNumber: formattedPhone,
						dateCreate: {
							$gte: fiveMinutesBefore,
							$lte: fiveMinutesAfter,
						},
					},
					{
						populate: ['user'],
						orderBy: { dateCreate: 'DESC' },
					},
				);
			} else {
				await job.log(`[БД] ⚠ Отсутствует callId и dateCreate, поиск звонка пропускается`);
			}

			if (callEntity) {
				await job.log(
					`[БД] Найден звонок: id=${callEntity.id}, user.bitrixId=${callEntity.user?.bitrixId || 'НЕТ'}, linkRecord=${callEntity.linkRecord ? 'ЕСТЬ' : 'НЕТ'}`,
				);
			} else {
				await job.log(`[БД] Звонок НЕ найден в БД`);
			}
			this.logger.log(`CallEntityId ${callEntity?.id}`);

			// Получаем ответственного из callEntity.user.bitrixId, fallback на 17
			let assignedById = 17;
			if (callEntity?.user?.bitrixId) {
				assignedById = callEntity.user.bitrixId;
				await job.log(`[ОТВЕТСТВЕННЫЙ] Найден bitrixId из звонка: ${assignedById}`);
				this.logger.log(
					`Found call entity with user bitrixId: ${assignedById} for phone ${formattedPhone}`,
				);
			} else {
				await job.log(
					`[ОТВЕТСТВЕННЫЙ] Не найден bitrixId, используется дефолтный: ${assignedById}`,
				);
				this.logger.log(`No user bitrixId found, using default: ${assignedById}`);
			}

			// Проверяем наличие номера в БД (ContactPhoneEntity)
			await job.log(`[БД] Проверка номера ${formattedPhone} в ContactPhoneEntity...`);
			const isInDatabase = await this.isPhoneInDatabase(formattedPhone);
			await job.log(`[БД] Номер в ContactPhoneEntity: ${isInDatabase ? 'ДА' : 'НЕТ'}`);
			this.logger.debug(`Phone ${formattedPhone} is in database: ${isInDatabase}`);

			// Если номер есть в БД - ничего не делаем в Bitrix
			if (isInDatabase) {
				await job.log(
					`[ПРОПУСК] Номер есть в ContactPhoneEntity, операции с Bitrix пропускаются`,
				);
				this.logger.log(
					`Phone ${formattedPhone} is in database (ContactPhoneEntity), skipping Bitrix operations`,
				);
				return;
			}

			// Номера нет в БД - работаем с Bitrix
			await job.log(`[BITRIX] Номер не в БД, начинаем обработку в Bitrix...`);
			this.logger.log(`Phone ${formattedPhone} not in database, processing in Bitrix...`);

			// Ищем контакт в Bitrix
			await job.log(`[BITRIX] Поиск контакта по телефону ${formattedPhone}...`);
			let contactId: string | null = null;
			const existingContact = await this.bitrixService.findContactByPhone(formattedPhone);

			if (existingContact) {
				contactId = existingContact.id;
				await job.log(`[BITRIX] ✓ Найден существующий контакт: ID=${contactId}`);
				this.logger.log(`Found existing Bitrix contact: ${contactId}`);
			} else {
				// Создаем новый контакт в Bitrix
				await job.log(`[BITRIX] Контакт не найден. Создание нового контакта...`);
				this.logger.log(`Creating new Bitrix contact for phone: ${formattedPhone}`);

				const contactFields: any = {
					PHONE: [{ VALUE: formattedPhone, VALUE_TYPE: 'WORK' }],
					NAME: `Клиент ${formattedPhone}`,
				};

				// Ставим ответственного на контакт, если есть
				if (assignedById) {
					contactFields.ASSIGNED_BY_ID = assignedById;
					await job.log(`[BITRIX] Ответственный для нового контакта: ${assignedById}`);
					this.logger.log(`Setting contact assigned by ID: ${assignedById}`);
				}

				await job.log(`[BITRIX] Отправка запроса на создание контакта в Bitrix...`);
				await job.log(
					`[BITRIX API] crm.contact.add - Данные для Postman:\n${JSON.stringify({ fields: contactFields }, null, 2)}`,
				);
				const createResult = await this.bitrixService.createContact({
					fields: contactFields,
				});

				if (createResult && createResult.result) {
					contactId = String(createResult.result);
					await job.log(
						`[BITRIX] ✓ Создан новый контакт: ID=${contactId}, ответственный=${assignedById || 'не указан'}`,
					);
					this.logger.log(
						`Created new Bitrix contact: ${contactId} with assigned by ID: ${assignedById || 'none'}`,
					);
				} else {
					await job.log(
						`[BITRIX] ✗ Не удалось создать контакт. Ответ: ${JSON.stringify(createResult)}`,
					);
					this.logger.warn(
						`Failed to create Bitrix contact for phone: ${formattedPhone}`,
					);
					// Если не удалось создать контакт, прекращаем обработку
					return;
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

			// Привязываем контакт к сделке
			dealFields.CONTACT_ID = contactId;

			// Если найден ответственный, добавляем его
			if (assignedById) {
				dealFields.ASSIGNED_BY_ID = assignedById;
				this.logger.log(`Setting assigned by ID: ${assignedById}`);
			}

			await job.log(
				`[BITRIX] Создание сделки в Bitrix. Поля: TITLE="${dealFields.TITLE}", CONTACT_ID=${contactId}, ASSIGNED_BY_ID=${assignedById}, CATEGORY_ID=${dealFields.CATEGORY_ID}`,
			);
			await job.log(`[BITRIX] Отправка запроса на создание сделки...`);
			await job.log(
				`[BITRIX API] crm.deal.add - Данные для Postman:\n${JSON.stringify({ fields: dealFields }, null, 2)}`,
			);

			// Создаем сделку в Битрикс24
			const result = await this.bitrixService.createDeal({ fields: dealFields });

			if (result && result.result) {
				const dealId = result.result;
				await job.log(
					`[BITRIX] ✓✓✓ Сделка успешно создана! dealId=${dealId}, callId=${callId || 'НЕТ'}, contactId=${contactId}`,
				);
				this.logger.log(
					`Successfully created Bitrix24 deal ${dealId} for callback request ${callId || formattedPhone} with contact ${contactId}`,
				);

				// Загружаем запись разговора к контакту (он автоматически отобразится в связанной сделке)
				if (callEntity?.linkRecord && contactId) {
					await job.log(`[ЗАПИСЬ] Загрузка записи звонка в контакт ${contactId}...`);
					await job.log(`[ЗАПИСЬ] linkRecord: ${callEntity.linkRecord}`);
					this.logger.log(
						`Uploading call record to contact. linkRecord: ${callEntity.linkRecord}, contactId: ${contactId}, assignedById: ${assignedById}`,
					);
					await this.uploadCallRecordToBitrix(callEntity, contactId, assignedById);
					await job.log(`[ЗАПИСЬ] ✓ Запись звонка загружена`);
				} else {
					await job.log(
						`[ЗАПИСЬ] Запись не загружена. linkRecord=${callEntity?.linkRecord || 'НЕТ'}, contactId=${contactId || 'НЕТ'}`,
					);
					this.logger.log(
						`No call record to upload. linkRecord: ${callEntity?.linkRecord || 'none'}, contactId: ${contactId || 'none'}`,
					);
				}

				await job.log(
					`[ЗАВЕРШЕНО] ✓✓✓ Обработка успешно завершена! Создана новая сделка ${dealId}`,
				);
			} else {
				await job.log(
					`[BITRIX] ✗✗✗ Неожиданный ответ при создании сделки: ${JSON.stringify(result)}`,
				);
				this.logger.warn(
					`Bitrix24 deal creation returned unexpected result for callback request ${callId || formattedPhone}:`,
					result,
				);
			}
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : String(error);
			const errorStack = error instanceof Error ? error.stack : '';
			await job.log(
				`[ОШИБКА] ✗✗✗ Критическая ошибка при обработке обратного перезвона: ${errorMessage}`,
			);
			await job.log(`[ОШИБКА] Stack trace: ${errorStack}`);
			this.logger.error(`Error creating Bitrix24 deal for callback request:`, error);
			throw error;
		}
	}

	/**
	 * Формирует путь к файлу записи звонка
	 * Просто добавляет nas/ к linkRecord из БД
	 */
	private findCallRecordFile(linkRecord: string): string | null {
		// Убираем ведущий слэш, если есть
		const cleanPath = linkRecord.startsWith('/') ? linkRecord.slice(1) : linkRecord;

		// Формируем полный путь: nas/ + linkRecord
		const filePath = path.resolve(process.cwd(), 'nas', cleanPath);

		return filePath;
	}

	/**
	 * Обрабатывает звонок, не связанный ни с каким ContactPerson и ни с каким Account
	 * Создает звонок в Битрикс, ищет/создает контакт, ищет/создает сделку
	 *
	 * @param callId - ID звонка для обработки
	 * @param job - Job объект для логирования
	 * @param webhookData - Данные webhook от Mango для маппинга полей (опционально)
	 */
	@CreateRequestContext()
	private async processUnlinkedCall(
		callId: string,
		job: Job,
		webhookData?: Record<string, string>,
	): Promise<void> {
		try {
			await job.log(`[НАЧАЛО] Обработка звонка без связей: callId=${callId}`);
			this.logger.log(`Processing unlinked call: ${callId}`);

			// Загружаем CallEntity с populate user
			const callEntity = await this.em
				.getRepository(CallEntity)
				.findOne({ id: callId }, { populate: ['user'] });

			if (!callEntity) {
				await job.log(`[ОШИБКА] Звонок не найден: callId=${callId}`);
				this.logger.warn(`Call entity not found: ${callId}`);
				return;
			}

			// Выводим данные CallEntity в логи
			await job.log(`[CALL_ENTITY] Данные звонка: ${JSON.stringify(callEntity)}`);

			const phoneNumber = callEntity.phoneNumber;
			if (!phoneNumber) {
				await job.log(`[ОШИБКА] Отсутствует номер телефона в звонке`);
				this.logger.warn(`No phone number in call entity: ${callId}`);
				return;
			}

			// Проверяем что номер НЕ связан ни с ContactPerson, ни с Account
			const isInDatabase = await this.isPhoneInDatabase(phoneNumber);
			if (isInDatabase) {
				await job.log(`[ПРОПУСК] Номер ${phoneNumber} связан с ContactPerson или Account`);
				this.logger.log(
					`Phone ${phoneNumber} is already linked to ContactPerson or Account, skipping`,
				);
				return;
			}

			await job.log(
				`[БД] Номер ${phoneNumber} НЕ связан с ContactPerson/Account, продолжаем`,
			);

			// Определяем параметры звонка
			const isIncoming = callEntity.incoming ?? true;
			const isSuccessful = (callEntity.duration ?? 0) > 0;
			const bitrixUserId = callEntity.user?.bitrixId || 17;

			await job.log(
				`[ЗВОНОК] Тип: ${isIncoming ? 'входящий' : 'исходящий'}, Успешный: ${isSuccessful ? 'да' : 'нет'}, Ответственный: ${bitrixUserId}`,
			);

			// Шаг 1: Создаем звонок в Битриксе через telephony.externalcall.register
			// Сначала регистрируем звонок БЕЗ привязки к сущности
			const registerParams = {
				USER_ID: bitrixUserId,
				PHONE_NUMBER: phoneNumber,
				TYPE: isIncoming ? 2 : 1, // 1 = исходящий, 2 = входящий
				CALL_START_DATE: callEntity.dateCreate?.toISOString() || new Date().toISOString(),
				CRM_CREATE: 0, // Не создаем автоматически сущности
				SHOW: 0, // Не показываем карточку (звонок завершен)
			};

			await job.log(`[BITRIX] Регистрация звонка в Bitrix24...`);
			this.logger.log(`Registering call in Bitrix: ${JSON.stringify(registerParams)}`);

			const callRegisterResult = await this.bitrixService.restCall<{ CALL_ID: string }>(
				'telephony.externalcall.register',
				registerParams,
			);

			if (!callRegisterResult?.CALL_ID) {
				await job.log(`[ОШИБКА] Не удалось зарегистрировать звонок в Bitrix24`);
				this.logger.error('Failed to register call in Bitrix24');
				return;
			}

			const bitrixCallId = callRegisterResult.CALL_ID;
			await job.log(`[BITRIX] ✓ Звонок зарегистрирован: CALL_ID=${bitrixCallId}`);
			this.logger.log(`Call registered in Bitrix with CALL_ID: ${bitrixCallId}`);

			// Сохраняем bitrixId в CallEntity
			callEntity.bitrixId = bitrixCallId;
			await this.em.persistAndFlush(callEntity);
			await job.log(`[БД] ✓ bitrixId сохранен в CallEntity`);

			// Если есть запись звонка, прикрепляем её
			if (callEntity.linkRecord) {
				await job.log(`[ЗАПИСЬ] Прикрепление записи звонка...`);
				try {
					// Формируем полный путь к файлу записи (nas/ + linkRecord)
					const recordPath = this.findCallRecordFile(callEntity.linkRecord);

					if (!recordPath) {
						await job.log(
							`[ЗАПИСЬ] Не удалось сформировать путь к файлу: ${callEntity.linkRecord}`,
						);
						throw new Error('Invalid record path');
					}

					await job.log(`[ЗАПИСЬ] Полный путь к файлу: ${recordPath}`);

					// Проверяем существует ли файл
					if (fs.existsSync(recordPath)) {
						const fileBuffer = fs.readFileSync(recordPath);
						await job.log(
							`[ЗАПИСЬ] Файл загружен: ${recordPath}, размер: ${fileBuffer.length} байт`,
						);

						const fileName = path.basename(recordPath);
						const base64Content = fileBuffer.toString('base64');

						const attachParams = {
							CALL_ID: bitrixCallId,
							FILENAME: fileName,
							FILE_CONTENT: base64Content,
						};

						await this.bitrixService.restCall<unknown>(
							'telephony.externalcall.attachRecord',
							attachParams,
						);
						await job.log(`[ЗАПИСЬ] ✓ Запись прикреплена к звонку`);
					} else {
						await job.log(`[ЗАПИСЬ] Файл не найден: ${recordPath}`);
					}
				} catch (attachError) {
					await job.log(`[ЗАПИСЬ] Ошибка прикрепления записи: ${attachError.message}`);
					this.logger.warn(`Failed to attach call record: ${attachError}`);
					// Продолжаем выполнение, запись не критична
				}
			}

			// Шаг 2: Ищем контакт в Битриксе по номеру телефона
			await job.log(`[BITRIX] Поиск контакта по номеру ${phoneNumber}...`);
			let contactId: string | null = null;
			const existingContact = await this.bitrixService.findContactByPhone(phoneNumber);

			if (existingContact) {
				contactId = existingContact.id;
				await job.log(`[BITRIX] ✓ Контакт найден: ID=${contactId}`);
				this.logger.log(`Found existing Bitrix contact: ${contactId}`);
			} else {
				// Создаем контакт без имени и описания
				await job.log(`[BITRIX] Контакт не найден, создаем новый...`);
				const contactFields = {
					PHONE: [{ VALUE: phoneNumber, VALUE_TYPE: 'WORK' }],
					ASSIGNED_BY_ID: bitrixUserId,
				};

				const createResult = await this.bitrixService.createContact({
					fields: contactFields,
				});

				if (createResult?.result) {
					contactId = String(createResult.result);
					await job.log(`[BITRIX] ✓ Создан новый контакт: ID=${contactId}`);
					this.logger.log(`Created new Bitrix contact: ${contactId}`);
				} else {
					await job.log(`[ОШИБКА] Не удалось создать контакт в Bitrix24`);
					this.logger.error('Failed to create contact in Bitrix24');
					return;
				}
			}

			// Привязываем звонок к контакту через telephony.externalcall.finish
			await job.log(`[BITRIX] Привязка звонка к контакту...`);
			try {
				const finishParams = {
					CALL_ID: bitrixCallId,
					USER_ID: bitrixUserId,
					DURATION: callEntity.duration || 0,
					STATUS_CODE: isSuccessful ? 200 : 304, // 200 = успешный, 304 = неуспешный
					CRM_ENTITY_TYPE: 'CONTACT',
					CRM_ENTITY_ID: Number(contactId),
				};

				await this.bitrixService.restCall<unknown>(
					'telephony.externalcall.finish',
					finishParams,
				);
				await job.log(`[BITRIX] ✓ Звонок привязан к контакту`);
			} catch (finishError) {
				await job.log(`[BITRIX] Ошибка привязки звонка: ${finishError.message}`);
				this.logger.warn(`Failed to finish call: ${finishError}`);
				// Продолжаем, это не критично
			}

			// Шаг 3: Если контакт существовал, ищем активную сделку в воронке
			const funnelId = BitrixDealCategory.MAIN_SALES;

			// Используем стадии из конфига (уже настроены под ваш Битрикс)
			const activeStageIds = [...FALLBACK_ACTIVE_STAGE_IDS];
			await job.log(
				`[BITRIX] Используются активные стадии из конфига: ${activeStageIds.join(', ')}`,
			);

			let dealId: string | null = null;
			let isNewDeal = false;

			if (existingContact) {
				await job.log(
					`[BITRIX] Поиск активной сделки для контакта ${contactId} в воронке ${funnelId}...`,
				);
				const activeDeal = await this.bitrixService.findActiveDealByContact(
					contactId,
					funnelId,
					activeStageIds,
				);

				if (activeDeal) {
					dealId = activeDeal.id;
					await job.log(
						`[BITRIX] ✓ Найдена активная сделка: ID=${dealId}, стадия=${activeDeal.stageId}`,
					);
					this.logger.log(`Found active deal: ${dealId} for contact ${contactId}`);
				} else {
					await job.log(
						`[BITRIX] Активная сделка не найдена или сделка неактивная, создаем новую`,
					);
					isNewDeal = true;
				}
			} else {
				await job.log(`[BITRIX] Контакт был создан, создаем новую сделку`);
				isNewDeal = true;
			}

			// Шаг 4: Если сделка неактивная или нет вообще - создаем новую
			if (isNewDeal) {
				await job.log(`[BITRIX] Создание новой сделки в воронке ${funnelId}...`);

				// Применяем маппинг полей Mango → Bitrix (если есть данные webhook)
				let mappedFields: Record<string, any> = {};
				if (webhookData && Object.keys(webhookData).length > 0) {
					await job.log(`[МАППИНГ] Применение маппинга полей Mango → Bitrix...`);
					mappedFields = this.applyMangoToBitrixMapping(
						webhookData,
						this.formatPhoneNumber.bind(this),
					);
					await job.log(
						`[МАППИНГ] ✓ Замапплено полей: ${Object.keys(mappedFields).length}`,
					);
					await job.log(`[МАППИНГ] Поля: ${JSON.stringify(Object.keys(mappedFields))}`);
				}

				// Формируем поля сделки: маппинг + обязательные поля
				const dealFields: any = {
					...mappedFields, // Поля из маппинга (UTM, callId, и т.д.)
					TITLE: UNLINKED_CALL_DEAL_TITLE, // Переопределяем название
					CATEGORY_ID: funnelId, // Воронка 9 (переопределяем маппинг где CATEGORY_ID=1)
					STAGE_ID: DEFAULT_NEW_DEAL_STAGE, // Новая сделка
					CONTACT_ID: contactId, // Привязка к контакту
					ASSIGNED_BY_ID: bitrixUserId, // Ответственный
					COMMENTS: `Автоматически создана из звонка.\nТелефон: ${phoneNumber}\nCallID: ${callId}\nBitrix Call ID: ${bitrixCallId}`,
				};

				await job.log(
					`[BITRIX] Поля сделки (с маппингом): ${JSON.stringify(Object.keys(dealFields))}`,
				);

				const createDealResult = await this.bitrixService.createDeal({
					fields: dealFields,
				});

				if (createDealResult?.result) {
					dealId = String(createDealResult.result);
					await job.log(`[BITRIX] ✓ Создана новая сделка: ID=${dealId}`);
					this.logger.log(`Created new deal: ${dealId}`);
				} else {
					await job.log(`[ОШИБКА] Не удалось создать сделку в Bitrix24`);
					this.logger.error('Failed to create deal in Bitrix24');
					return;
				}
			}

			await job.log(
				`[ЗАВЕРШЕНО] Обработка звонка завершена успешно. Контакт: ${contactId}, Сделка: ${dealId}, Bitrix Call ID: ${bitrixCallId}`,
			);
			this.logger.log(
				`Successfully processed unlinked call ${callId}: contact=${contactId}, deal=${dealId}, bitrixCallId=${bitrixCallId}`,
			);
		} catch (error) {
			this.logger.error('Error processing unlinked call:', error);
			await job.log(`[ОШИБКА] Критическая ошибка: ${error.message}`);
			throw error;
		}
	}
}
