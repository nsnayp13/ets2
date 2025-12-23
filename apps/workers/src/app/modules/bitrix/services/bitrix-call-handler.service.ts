import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, BitrixService } from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import { UNLINKED_CALL_DEAL_TITLE, isInternalPhoneNumber } from '@ets/config';
import * as fs from 'fs';
import * as path from 'path';
import { BitrixPhoneUtils } from '../utils/bitrix-phone.utils';
import { BitrixMappingUtils } from '../utils/bitrix-mapping.utils';
import { BitrixFileUtils } from '../utils/bitrix-file.utils';

/**
 * Сервис для обработки звонков в контексте Bitrix интеграции
 */
@Injectable()
export class BitrixCallHandlerService {
	private readonly logger = new Logger(BitrixCallHandlerService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
		private readonly phoneUtils: BitrixPhoneUtils,
		private readonly mappingUtils: BitrixMappingUtils,
		private readonly fileUtils: BitrixFileUtils,
	) {}

	/**
	 * Обрабатывает звонок, не связанный ни с каким ContactPerson и ни с каким Account
	 * Создает звонок в Битрикс, ищет/создает контакт, ищет/создает сделку
	 *
	 * @param callId - ID звонка для обработки
	 * @param job - Job объект для логирования
	 * @param webhookData - Данные webhook от Mango для маппинга полей (опционально)
	 */
	@CreateRequestContext()
	async processUnlinkedCall(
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

			// Проверяем, что номер не внутренний (меньше 11 цифр)
			if (isInternalPhoneNumber(phoneNumber)) {
				await job.log(
					`[ПРОПУСК] Номер ${phoneNumber} является внутренним (меньше 11 цифр), пропускаем отправку в Bitrix`,
				);
				this.logger.log(
					`Phone ${phoneNumber} is internal (less than 11 digits), skipping Bitrix processing`,
				);
				return;
			}

			// Проверяем что номер НЕ связан ни с ContactPerson, ни с Account
			const isInDatabase = await this.phoneUtils.isPhoneInDatabase(phoneNumber);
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
			const bitrixUserId = callEntity.user?.bitrixId || 992;
			// Определяем statusCode: используем из callEntity, если нет - fallback на основе duration
			const statusCode =
				callEntity.statusCode ?? ((callEntity.duration ?? 0) > 0 ? 200 : 304);

			await job.log(
				`[ЗВОНОК] Тип: ${isIncoming ? 'входящий' : 'исходящий'}, Статус: ${statusCode}, Ответственный: ${bitrixUserId}`,
			);

			// Регистрируем звонок в Битриксе
			const bitrixCallId = await this.registerCallInBitrix(
				callEntity,
				bitrixUserId,
				isIncoming,
				job,
			);

			if (!bitrixCallId) {
				return; // Ошибка уже залогирована
			}

			// Прикрепляем запись звонка (если есть)
			await this.attachCallRecord(callEntity, bitrixCallId, job);

			// Находим или создаем контакт
			const contactId = await this.findOrCreateContact(phoneNumber, bitrixUserId, job);

			if (!contactId) {
				return; // Ошибка уже залогирована
			}

			// Привязываем звонок к контакту
			await this.finishCall(
				bitrixCallId,
				bitrixUserId,
				callEntity.duration || 0,
				statusCode,
				contactId,
				job,
			);

			// Проверяем, есть ли уже сделка для этого номера
			// Ищем все звонки по номеру где dealId is not null
			const existingCallsWithDeal = await this.em
				.getRepository(CallEntity)
				.find({ phoneNumber, dealId: { $ne: null } }, { limit: 1 });

			let dealId: string | null = null;

			if (existingCallsWithDeal.length === 0) {
				// Создаем сделку только если нет ни одной сделки для этого номера
				dealId = await this.createDealForPhone(
					contactId,
					phoneNumber,
					callId,
					bitrixCallId,
					webhookData,
					callEntity,
					job,
				);

				// Сохраняем dealId в CallEntity
				if (dealId) {
					callEntity.dealId = dealId;
					await this.em.persistAndFlush(callEntity);
					await job.log(`[БД] ✓ dealId сохранен в CallEntity: ${dealId}`);
				}
			} else {
				// Используем dealId из существующего звонка
				dealId = existingCallsWithDeal[0].dealId || null;
				await job.log(
					`[ПРОПУСК] Для номера ${phoneNumber} уже существует сделка (${dealId}), пропускаем создание`,
				);
			}

			// Загружаем запись звонка как активность к контакту (отобразится в сделке)
			if (callEntity.linkRecord && contactId) {
				await job.log(`[АКТИВНОСТЬ] Создание активности с записью для контакта...`);
				try {
					await this.uploadCallRecordToBitrix(callEntity, contactId, bitrixUserId);
					await job.log(`[АКТИВНОСТЬ] ✓ Активность создана, запись видна в Битриксе`);
				} catch (activityError) {
					await job.log(
						`[АКТИВНОСТЬ] Ошибка создания активности: ${activityError.message}`,
					);
					this.logger.warn('Failed to create activity:', activityError);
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

	/**
	 * Регистрирует звонок в Битриксе через telephony.externalcall.register
	 */
	private async registerCallInBitrix(
		callEntity: CallEntity,
		bitrixUserId: number,
		isIncoming: boolean,
		job: Job,
	): Promise<string | null> {
		const registerParams = {
			USER_ID: bitrixUserId,
			PHONE_NUMBER: callEntity.phoneNumber,
			TYPE: isIncoming ? 2 : 1, // 1 = исходящий, 2 = входящий
			CALL_START_DATE: callEntity.dateCreate?.toISOString() || new Date().toISOString(),
			CRM_CREATE: 0,
			SHOW: 0,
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
			return null;
		}

		const bitrixCallId = callRegisterResult.CALL_ID;
		await job.log(`[BITRIX] ✓ Звонок зарегистрирован: CALL_ID=${bitrixCallId}`);
		this.logger.log(`Call registered in Bitrix with CALL_ID: ${bitrixCallId}`);

		// Сохраняем bitrixId в CallEntity
		callEntity.bitrixId = bitrixCallId;
		await this.em.persistAndFlush(callEntity);
		await job.log(`[БД] ✓ bitrixId сохранен в CallEntity`);

		return bitrixCallId;
	}

	/**
	 * Прикрепляет запись звонка к зарегистрированному звонку в Битриксе
	 */
	private async attachCallRecord(
		callEntity: CallEntity,
		bitrixCallId: string,
		job: Job,
	): Promise<void> {
		if (!callEntity.linkRecord) {
			return;
		}

		await job.log(`[ЗАПИСЬ] Прикрепление записи звонка...`);
		try {
			const recordPath = this.fileUtils.findCallRecordFile(callEntity.linkRecord);

			if (!recordPath) {
				await job.log(
					`[ЗАПИСЬ] Не удалось сформировать путь к файлу: ${callEntity.linkRecord}`,
				);
				return;
			}

			await job.log(`[ЗАПИСЬ] Полный путь к файлу: ${recordPath}`);

			if (!fs.existsSync(recordPath)) {
				await job.log(`[ЗАПИСЬ] Файл не найден: ${recordPath}`);
				return;
			}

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
		} catch (attachError) {
			await job.log(`[ЗАПИСЬ] Ошибка прикрепления записи: ${attachError.message}`);
			this.logger.warn(`Failed to attach call record: ${attachError}`);
		}
	}

	/**
	 * Находит или создает контакт в Битриксе
	 */
	private async findOrCreateContact(
		phoneNumber: string,
		bitrixUserId: number,
		job: Job,
	): Promise<string | null> {
		await job.log(`[BITRIX] Поиск контакта по номеру ${phoneNumber}...`);
		const existingContact = await this.bitrixService.findContactByPhone(phoneNumber);

		if (existingContact) {
			await job.log(`[BITRIX] ✓ Контакт найден: ID=${existingContact.id}`);
			this.logger.log(`Found existing Bitrix contact: ${existingContact.id}`);
			return existingContact.id;
		}

		// Создаем контакт без имени и описания
		await job.log(`[BITRIX] Контакт не найден, создаем новый...`);
		const contactFields = {
			PHONE: [{ VALUE: phoneNumber, VALUE_TYPE: 'WORK' }],
			ASSIGNED_BY_ID: 992,
		};

		const createResult = await this.bitrixService.createContact({
			fields: contactFields,
		});

		if (createResult?.result) {
			const contactId = String(createResult.result);
			await job.log(`[BITRIX] ✓ Создан новый контакт: ID=${contactId}`);
			this.logger.log(`Created new Bitrix contact: ${contactId}`);
			return contactId;
		}

		await job.log(`[ОШИБКА] Не удалось создать контакт в Bitrix24`);
		this.logger.error('Failed to create contact in Bitrix24');
		return null;
	}

	/**
	 * Завершает звонок и привязывает к контакту
	 * @param statusCode - Код статуса звонка для Bitrix24 (200=успешный, 304=пропущенный, 486=занято, 603=отклонено)
	 */
	private async finishCall(
		bitrixCallId: string,
		bitrixUserId: number,
		duration: number,
		statusCode: number,
		contactId: string,
		job: Job,
	): Promise<void> {
		await job.log(`[BITRIX] Привязка звонка к контакту со статусом ${statusCode}...`);
		try {
			const finishParams = {
				CALL_ID: bitrixCallId,
				USER_ID: bitrixUserId,
				DURATION: duration,
				STATUS_CODE: statusCode,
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
		}
	}

	/**
	 * Создает сделку для номера телефона в воронке 14
	 * Вызывается только если для номера еще нет сделки
	 */
	private async createDealForPhone(
		contactId: string,
		phoneNumber: string,
		callId: string,
		bitrixCallId: string,
		webhookData: Record<string, string> | undefined,
		callEntity: CallEntity,
		job: Job,
	): Promise<string | null> {
		const funnelId = 14; // Воронка 14 для звонков
		await job.log(`[BITRIX] Создание сделки в воронке ${funnelId}...`);

		// Определяем стадию: если call.user.bitrixId есть то C14:PREPARATION иначе C14:NEW
		const stageId = callEntity.user?.bitrixId ? 'C14:PREPARATION' : 'C14:NEW';
		await job.log(
			`[BITRIX] Стадия: ${stageId} (user.bitrixId: ${callEntity.user?.bitrixId || 'нет'})`,
		);

		// Применяем маппинг полей Mango → Bitrix (если есть данные webhook)
		let mappedFields: Record<string, any> = {};
		if (webhookData && Object.keys(webhookData).length > 0) {
			await job.log(`[МАППИНГ] Применение маппинга полей Mango → Bitrix...`);
			mappedFields = this.mappingUtils.applyMangoToBitrixMapping(
				webhookData,
				this.phoneUtils.formatPhoneNumber.bind(this.phoneUtils),
			);
			await job.log(`[МАППИНГ] ✓ Замапплено полей: ${Object.keys(mappedFields).length}`);
		}

		// Определяем ответственного: используем user.bitrixId если есть, иначе 992
		const assignedById = callEntity.user?.bitrixId || 992;

		// Формируем поля сделки: маппинг + обязательные поля
		const dealFields: any = {
			...mappedFields,
			TITLE: UNLINKED_CALL_DEAL_TITLE,
			CATEGORY_ID: funnelId,
			STAGE_ID: stageId,
			CONTACT_ID: contactId,
			ASSIGNED_BY_ID: assignedById, // Заполняем ответственного напрямую
			COMMENTS: `Автоматически создана из звонка.\nТелефон: ${phoneNumber}\nCallID: ${callId}\nBitrix Call ID: ${bitrixCallId}`,
		};

		await job.log(
			`[BITRIX] Поля сделки (с маппингом): ${JSON.stringify(Object.keys(dealFields))}`,
		);

		const createDealResult = await this.bitrixService.createDeal({
			fields: dealFields,
		});

		if (createDealResult?.result) {
			const dealId = String(createDealResult.result);
			await job.log(`[BITRIX] ✓ Создана новая сделка: ID=${dealId} в воронке ${funnelId}`);
			this.logger.log(`Created new deal: ${dealId} in funnel ${funnelId}`);
			return dealId;
		}

		await job.log(`[ОШИБКА] Не удалось создать сделку в Bitrix24`);
		this.logger.error('Failed to create deal in Bitrix24');
		return null;
	}

	/**
	 * Загружает запись звонка в Битрикс24 и привязывает к контакту
	 */
	async uploadCallRecordToBitrix(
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
				`[UPLOAD_CALL_RECORD] Starting upload. linkRecord: ${linkRecord}, contactId: ${contactId}`,
			);

			const filePath = this.fileUtils.findCallRecordFile(linkRecord);
			if (!filePath) {
				this.logger.warn(`[UPLOAD_CALL_RECORD] File not found. linkRecord: ${linkRecord}`);
				return;
			}

			this.logger.log(`[UPLOAD_CALL_RECORD] Found file at: ${filePath}`);

			const fileStats = fs.statSync(filePath);
			this.logger.log(`[UPLOAD_CALL_RECORD] File size: ${fileStats.size} bytes`);

			if (!fileStats.size || fileStats.size === 0) {
				this.logger.warn(`[UPLOAD_CALL_RECORD] File is empty: ${filePath}`);
				return;
			}

			const fileBuffer = fs.readFileSync(filePath);

			const result = await this.bitrixService.addCallActivity(
				'contact',
				contactId,
				'Звонок',
				fileBuffer,
				path.basename(filePath),
				callEntity.phoneNumber,
				callEntity.duration,
				assignedById,
				callEntity.incoming,
			);

			// Сохраняем bitrixId если его еще нет
			// addCallActivity создает новый звонок и возвращает его CALL_ID
			if (result?.result && !callEntity.bitrixId) {
				callEntity.bitrixId = String(result.result);
				await this.em.persistAndFlush(callEntity);
				this.logger.log(
					`[UPLOAD_CALL_RECORD] bitrixId сохранен в CallEntity: ${callEntity.bitrixId}`,
				);
			} else if (callEntity.bitrixId) {
				this.logger.log(
					`[UPLOAD_CALL_RECORD] bitrixId уже существует: ${callEntity.bitrixId}`,
				);
			}

			this.logger.log(`[UPLOAD_CALL_RECORD] Successfully uploaded to Bitrix`);
		} catch (error) {
			this.logger.error('[UPLOAD_CALL_RECORD] Error:', error);
			throw error;
		}
	}

	/**
	 * Создает сделку для звонка с неизвестным номером телефона
	 * Создается на КАЖДЫЙ звонок (без проверки существующих сделок)
	 * Воронка: CATEGORY_ID = 1
	 *
	 * @param callId - ID звонка для обработки
	 * @param job - Job объект для логирования
	 */
	@CreateRequestContext()
	async createDealFromUnknownPhone(callId: string, job: Job): Promise<void> {
		try {
			await job.log(`[НАЧАЛО] Создание сделки для неизвестного номера: callId=${callId}`);
			this.logger.log(`Creating deal for unknown phone, callId: ${callId}`);

			// Загружаем CallEntity с populate user
			const callEntity = await this.em
				.getRepository(CallEntity)
				.findOne({ id: callId }, { populate: ['user'] });

			if (!callEntity) {
				await job.log(`[ОШИБКА] Звонок не найден: callId=${callId}`);
				this.logger.warn(`Call entity not found: ${callId}`);
				return;
			}

			await job.log(`[CALL_ENTITY] ${JSON.stringify(callEntity)}`);

			const phoneNumber = callEntity.phoneNumber;
			if (!phoneNumber) {
				await job.log(`[ОШИБКА] Отсутствует номер телефона в звонке`);
				this.logger.warn(`No phone number in call entity: ${callId}`);
				return;
			}

			// Проверяем, что номер не внутренний (меньше 11 цифр)
			if (isInternalPhoneNumber(phoneNumber)) {
				await job.log(
					`[ПРОПУСК] Номер ${phoneNumber} является внутренним (меньше 11 цифр), пропускаем отправку в Bitrix`,
				);
				this.logger.log(
					`Phone ${phoneNumber} is internal (less than 11 digits), skipping Bitrix processing`,
				);
				return;
			}

			const isIncoming = callEntity.incoming ?? true;
			const bitrixUserId = callEntity.user?.bitrixId || 992;
			// Определяем statusCode: используем из callEntity, если нет - fallback на основе duration
			const statusCode =
				callEntity.statusCode ?? ((callEntity.duration ?? 0) > 0 ? 200 : 304);

			await job.log(
				`[ЗВОНОК] Телефон: ${phoneNumber}, Тип: ${isIncoming ? 'входящий' : 'исходящий'}, Статус: ${statusCode}, Ответственный: ${bitrixUserId}`,
			);

			// Шаг 1: Регистрируем звонок в Битриксе (ВСЕГДА)
			const bitrixCallId = await this.registerCallInBitrix(
				callEntity,
				bitrixUserId,
				isIncoming,
				job,
			);

			if (!bitrixCallId) {
				return;
			}

			// Прикрепляем запись (если есть)
			await this.attachCallRecord(callEntity, bitrixCallId, job);

			// Шаг 2: Находим или создаем контакт
			const contactId = await this.findOrCreateContact(phoneNumber, bitrixUserId, job);

			if (!contactId) {
				return;
			}

			// Привязываем звонок к контакту
			await this.finishCall(
				bitrixCallId,
				bitrixUserId,
				callEntity.duration || 0,
				statusCode,
				contactId,
				job,
			);

			// Проверяем, есть ли уже сделка для этого номера
			// Ищем все звонки по номеру где dealId is not null
			const existingCallsWithDeal = await this.em
				.getRepository(CallEntity)
				.find({ phoneNumber, dealId: { $ne: null } }, { limit: 1 });

			if (existingCallsWithDeal.length === 0) {
				// Создаем сделку только если нет ни одной сделки для этого номера
				const dealId = await this.createDealForPhone(
					contactId,
					phoneNumber,
					callId,
					bitrixCallId,
					callEntity.mango as Record<string, string> | undefined,
					callEntity,
					job,
				);

				// Сохраняем dealId в CallEntity
				if (dealId) {
					callEntity.dealId = dealId;
					await this.em.persistAndFlush(callEntity);
					await job.log(`[БД] ✓ dealId сохранен в CallEntity: ${dealId}`);
				}

				// Создаем активность с записью
				if (callEntity.linkRecord && contactId) {
					await job.log(`[АКТИВНОСТЬ] Создание активности с записью...`);
					try {
						await this.uploadCallRecordToBitrix(callEntity, contactId, bitrixUserId);
						await job.log(`[АКТИВНОСТЬ] ✓ Активность создана, запись видна в Битриксе`);
					} catch (activityError) {
						await job.log(`[АКТИВНОСТЬ] Ошибка: ${activityError.message}`);
						this.logger.warn('Failed to create activity:', activityError);
					}
				}

				await job.log(
					`[ЗАВЕРШЕНО] Сделка создана успешно. Контакт: ${contactId}, Сделка: ${dealId}, Bitrix Call ID: ${bitrixCallId}`,
				);
			} else {
				await job.log(
					`[ПРОПУСК] Для номера ${phoneNumber} уже существует сделка, пропускаем создание`,
				);

				// Создаем активность с записью даже если сделка не создана
				if (callEntity.linkRecord && contactId) {
					await job.log(`[АКТИВНОСТЬ] Создание активности с записью...`);
					try {
						await this.uploadCallRecordToBitrix(callEntity, contactId, bitrixUserId);
						await job.log(`[АКТИВНОСТЬ] ✓ Активность создана, запись видна в Битриксе`);
					} catch (activityError) {
						await job.log(`[АКТИВНОСТЬ] Ошибка: ${activityError.message}`);
						this.logger.warn('Failed to create activity:', activityError);
					}
				}
			}
		} catch (error) {
			this.logger.error('Error creating deal for unknown phone:', error);
			await job.log(`[ОШИБКА] ${error.message}`);
			throw error;
		}
	}
}
