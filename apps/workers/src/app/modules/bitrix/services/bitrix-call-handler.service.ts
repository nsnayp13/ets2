import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, BitrixService } from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	UNLINKED_CALL_DEAL_TITLE,
	isInternalPhoneNumber,
	BITRIX_ASSIGNED_BY_FALLBACK_ID,
} from '@ets/config';
import * as fs from 'fs';
import * as path from 'path';
import { BitrixPhoneUtils } from '../utils/bitrix-phone.utils';
import { BitrixMappingUtils } from '../utils/bitrix-mapping.utils';
import { BitrixFileUtils } from '../utils/bitrix-file.utils';
import { BitrixMangoUtils } from '../utils/bitrix-mango.utils';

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
		private readonly mangoUtils: BitrixMangoUtils,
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
			const bitrixUserId = callEntity.user?.bitrixId || BITRIX_ASSIGNED_BY_FALLBACK_ID;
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

			// Проверяем и создаем сделку, если нужно
			const dealId = await this.ensureDealForPhone(
				callEntity,
				phoneNumber,
				callId,
				bitrixCallId,
				contactId,
				webhookData,
				job,
			);

			// Загружаем запись звонка как активность к контакту (отобразится в сделке)
			await this.uploadCallRecordIfExists(callEntity, contactId, bitrixUserId, job);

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
	 * Создает сделку для звонка (все проверки условий уже выполнены в вызывающем коде)
	 * Возвращает dealId или null
	 * @param callId - ID звонка
	 * @param job - Job объект для логирования
	 * @param sourceFields - опциональные поля источника (UF_CRM_1765188062323, UF_CRM_1759840409223) при связи по номеру
	 * @param funnelId - ID воронки Bitrix (по умолчанию 14; 9 — воронка Авито для линии Мегафон Авито 79250287580)
	 */
	@CreateRequestContext()
	async createDealIfNeeded(
		callId: string,
		job: Job,
		sourceFields?: Record<string, unknown>,
		funnelId: number = 14,
	): Promise<string | null> {
		try {
			await job.log(`[DEAL_CREATE] Создание сделки для звонка: callId=${callId}`);
			this.logger.log(`Creating deal for call: ${callId}`);

			// Загружаем CallEntity с populate user
			const callEntity = await this.em
				.getRepository(CallEntity)
				.findOne({ id: callId }, { populate: ['user'] });

			if (!callEntity || !callEntity.phoneNumber) {
				await job.log(`[DEAL_CREATE] ОШИБКА: звонок не найден или нет номера`);
				return null;
			}

			const phoneNumber = callEntity.phoneNumber;

			// Проверяем, что для номера еще нет сделки
			const existingCallWithDeal = await this.em.getRepository(CallEntity).findOne(
				{
					phoneNumber,
					bitrix: { dealId: { $ne: null } },
				},
				{ fields: ['bitrix'] },
			);

			if (existingCallWithDeal?.bitrix?.dealId) {
				await job.log(
					`[DEAL_CREATE] Для номера ${phoneNumber} уже существует сделка (${existingCallWithDeal.bitrix.dealId})`,
				);
				return existingCallWithDeal.bitrix.dealId;
			}

			// Создаем контакт и сделку
			await job.log(`[DEAL_CREATE] Создание контакта и сделки...`);

			const bitrixUserId = callEntity.user?.bitrixId || BITRIX_ASSIGNED_BY_FALLBACK_ID;

			// Создаем или находим контакт
			const contactId = await this.findOrCreateContact(phoneNumber, bitrixUserId, job);
			if (!contactId) {
				await job.log(`[DEAL_CREATE] ОШИБКА: не удалось создать/найти контакт`);
				return null;
			}

			// Создаем сделку (без bitrixCallId, так как звонок еще не создан)
			// Используем временный bitrixCallId = 'pending' для логики создания
			const dealId = await this.createDealForPhone(
				contactId,
				phoneNumber,
				callId,
				'pending', // bitrixCallId будет обновлен позже
				callEntity.mango as Record<string, string> | undefined,
				callEntity,
				job,
				sourceFields,
				funnelId,
			);

			if (dealId) {
				// Сохраняем dealId в CallEntity.bitrix.dealId
				if (!callEntity.bitrix) {
					callEntity.bitrix = {};
				}
				callEntity.bitrix.dealId = dealId;
				await this.em.persistAndFlush(callEntity);
				await job.log(`[DEAL_CREATE] ✓ Сделка создана: dealId=${dealId}`);
			}

			return dealId;
		} catch (error) {
			this.logger.error('Error creating deal if needed:', error);
			await job.log(`[DEAL_CREATE] ОШИБКА: ${error.message}`);
			return null;
		}
	}

	/**
	 * Отправляет звонок в Bitrix (создает звонок и контакт, привязывает к сделке если есть)
	 * Сохраняет callId, contactId и dealId в CallEntity.bitrix
	 * @param callId - ID звонка для обработки
	 * @param job - Job объект для логирования
	 * @param dealId - Опциональный dealId для привязки звонка к сделке
	 */
	@CreateRequestContext()
	async sendCallToBitrix(callId: string, job: Job, dealId?: string | null): Promise<void> {
		try {
			await job.log(`[BITRIX_CALL] Начало отправки звонка в Bitrix: callId=${callId}`);
			this.logger.log(`Sending call to Bitrix: ${callId}`);

			// Загружаем CallEntity с populate user
			const callEntity = await this.em
				.getRepository(CallEntity)
				.findOne({ id: callId }, { populate: ['user'] });

			if (!callEntity) {
				await job.log(`[BITRIX_CALL] ОШИБКА: Звонок не найден: callId=${callId}`);
				this.logger.warn(`Call entity not found: ${callId}`);
				return;
			}

			const phoneNumber = callEntity.phoneNumber;
			if (!phoneNumber) {
				await job.log(`[BITRIX_CALL] ОШИБКА: Отсутствует номер телефона в звонке`);
				this.logger.warn(`No phone number in call entity: ${callId}`);
				return;
			}

			// Проверяем, что номер не внутренний (меньше 11 цифр)
			if (isInternalPhoneNumber(phoneNumber)) {
				await job.log(
					`[BITRIX_CALL] ПРОПУСК: Номер ${phoneNumber} является внутренним (меньше 11 цифр)`,
				);
				this.logger.log(
					`Phone ${phoneNumber} is internal (less than 11 digits), skipping Bitrix processing`,
				);
				return;
			}

			// Определяем параметры звонка
			const isIncoming = callEntity.incoming ?? true;
			const bitrixUserId = callEntity.user?.bitrixId || BITRIX_ASSIGNED_BY_FALLBACK_ID;
			const statusCode =
				callEntity.statusCode ?? ((callEntity.duration ?? 0) > 0 ? 200 : 304);

			await job.log(
				`[BITRIX_CALL] Тип: ${isIncoming ? 'входящий' : 'исходящий'}, Статус: ${statusCode}, Ответственный: ${bitrixUserId}`,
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

			// Находим или создаем контакт
			const contactId = await this.findOrCreateContact(phoneNumber, bitrixUserId, job);

			if (!contactId) {
				return; // Ошибка уже залогирована
			}

			// Привязываем звонок к контакту (создает активность)
			await this.finishCall(
				bitrixCallId,
				bitrixUserId,
				callEntity.duration || 0,
				statusCode,
				contactId,
				job,
			);

			// Прикрепляем запись звонка ПОСЛЕ finishCall (чтобы активность уже существовала)
			// Добавляем небольшую задержку, чтобы активность успела создаться в Bitrix24
			if (callEntity.linkRecord) {
				await job.log(
					`[ЗАПИСЬ] Ожидание создания активности перед прикреплением записи...`,
				);
				await new Promise(resolve => setTimeout(resolve, 2000)); // 2 секунды задержки
				await this.attachCallRecord(callEntity, bitrixCallId, job);
			}

			// Сохраняем callId и contactId в CallEntity.bitrix
			if (!callEntity.bitrix) {
				callEntity.bitrix = {};
			}
			callEntity.bitrix.callId = bitrixCallId;
			callEntity.bitrix.contactId = contactId;

			// Если dealId передан или уже есть в bitrix, привязываем звонок к сделке
			const finalDealId = dealId || callEntity.bitrix.dealId;
			if (finalDealId) {
				callEntity.bitrix.dealId = finalDealId;
				await job.log(`[BITRIX_CALL] Привязка звонка к сделке: dealId=${finalDealId}`);
				await this.attachCallToDeal(bitrixCallId, finalDealId, job);
			}

			await this.em.persistAndFlush(callEntity);
			await job.log(
				`[BITRIX_CALL] ✓ Данные сохранены в CallEntity.bitrix: callId=${bitrixCallId}, contactId=${contactId}, dealId=${finalDealId || 'нет'}`,
			);

			// ОТКЛЮЧЕНО: uploadCallRecordIfExists создает дубликат звонка
			// Запись уже прикреплена через attachCallRecord выше
			// await this.uploadCallRecordIfExists(callEntity, contactId, bitrixUserId, job);

			await job.log(
				`[BITRIX_CALL] ✓ Звонок успешно отправлен в Bitrix. Контакт: ${contactId}, Сделка: ${finalDealId || 'нет'}, Bitrix Call ID: ${bitrixCallId}`,
			);
			this.logger.log(
				`Successfully sent call ${callId} to Bitrix: contact=${contactId}, bitrixCallId=${bitrixCallId}`,
			);
		} catch (error) {
			this.logger.error('Error sending call to Bitrix:', error);
			await job.log(`[BITRIX_CALL] ОШИБКА: ${error.message}`);
			throw error;
		}
	}

	/**
	 * Создает сделку для звонка с неизвестным номером телефона
	 * Звонок и контакт уже созданы в Bitrix (через sendCallToBitrix)
	 * Только создаем сделку и записываем dealId в CallEntity.bitrix.dealId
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

			const phoneNumber = callEntity.phoneNumber;
			if (!phoneNumber) {
				await job.log(`[ОШИБКА] Отсутствует номер телефона в звонке`);
				this.logger.warn(`No phone number in call entity: ${callId}`);
				return;
			}

			// Проверяем, что звонок и контакт уже созданы в Bitrix
			if (!callEntity.bitrix?.callId || !callEntity.bitrix?.contactId) {
				await job.log(
					`[ОШИБКА] Звонок или контакт не созданы в Bitrix. callId: ${callEntity.bitrix?.callId || 'нет'}, contactId: ${callEntity.bitrix?.contactId || 'нет'}`,
				);
				this.logger.warn(
					`Call or contact not created in Bitrix for callId: ${callId}. Skipping deal creation.`,
				);
				return;
			}

			const bitrixCallId = callEntity.bitrix.callId;
			const contactId = callEntity.bitrix.contactId;

			await job.log(
				`[BITRIX] Используем существующие: callId=${bitrixCallId}, contactId=${contactId}`,
			);

			// Проверяем и создаем сделку, если нужно
			const dealId = await this.ensureDealForPhone(
				callEntity,
				phoneNumber,
				callId,
				bitrixCallId,
				contactId,
				callEntity.mango as Record<string, string> | undefined,
				job,
			);

			// Сохраняем dealId в CallEntity.bitrix.dealId
			if (dealId) {
				if (!callEntity.bitrix) {
					callEntity.bitrix = {};
				}
				callEntity.bitrix.dealId = dealId;
				await this.em.persistAndFlush(callEntity);
				await job.log(`[БД] ✓ dealId сохранен в CallEntity.bitrix.dealId: ${dealId}`);

				// Привязываем звонок к сделке (звонок уже привязан к контакту, теперь привязываем и к сделке)
				await this.attachCallToDeal(bitrixCallId, dealId, job);
			}

			await job.log(
				`[ЗАВЕРШЕНО] Обработка завершена. Контакт: ${contactId}, Сделка: ${dealId || 'не создана'}, Bitrix Call ID: ${bitrixCallId}`,
			);
		} catch (error) {
			this.logger.error('Error creating deal for unknown phone:', error);
			await job.log(`[ОШИБКА] ${error.message}`);
			throw error;
		}
	}

	/**
	 * Проверяет существование сделки для номера и создает её при необходимости
	 * @returns dealId созданной или существующей сделки, или null
	 */
	private async ensureDealForPhone(
		callEntity: CallEntity,
		phoneNumber: string,
		callId: string,
		bitrixCallId: string,
		contactId: string,
		webhookData: Record<string, string> | undefined,
		job: Job,
	): Promise<string | null> {
		// Оптимизированный запрос: ищем только один звонок с dealId в bitrix
		const existingCallWithDeal = await this.em.getRepository(CallEntity).findOne(
			{
				phoneNumber,
				bitrix: { dealId: { $ne: null } },
			},
			{ fields: ['bitrix'] },
		);

		if (existingCallWithDeal?.bitrix?.dealId) {
			await job.log(
				`[ПРОПУСК] Для номера ${phoneNumber} уже существует сделка (${existingCallWithDeal.bitrix.dealId}), пропускаем создание`,
			);
			return existingCallWithDeal.bitrix.dealId;
		}

		// Создаем сделку только если нет ни одной сделки для этого номера
		const dealId = await this.createDealForPhone(
			contactId,
			phoneNumber,
			callId,
			bitrixCallId,
			webhookData,
			callEntity,
			job,
		);

		// Сохраняем dealId в CallEntity.bitrix.dealId (не в dealId, так как это поле устарело)
		if (dealId) {
			if (!callEntity.bitrix) {
				callEntity.bitrix = {};
			}
			callEntity.bitrix.dealId = dealId;
			await this.em.persistAndFlush(callEntity);
			await job.log(`[БД] ✓ dealId сохранен в CallEntity.bitrix.dealId: ${dealId}`);
		}

		return dealId;
	}

	/**
	 * Загружает запись звонка как активность, если она существует
	 */
	private async uploadCallRecordIfExists(
		callEntity: CallEntity,
		contactId: string,
		bitrixUserId: number,
		job: Job,
	): Promise<void> {
		if (!callEntity.linkRecord || !contactId) {
			return;
		}

		await job.log(`[АКТИВНОСТЬ] Создание активности с записью для контакта...`);
		try {
			await this.uploadCallRecordToBitrix(callEntity, contactId, bitrixUserId);
			await job.log(`[АКТИВНОСТЬ] ✓ Активность создана, запись видна в Битриксе`);
		} catch (activityError) {
			await job.log(`[АКТИВНОСТЬ] Ошибка создания активности: ${activityError.message}`);
			this.logger.warn('Failed to create activity:', activityError);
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
			ASSIGNED_BY_ID: BITRIX_ASSIGNED_BY_FALLBACK_ID,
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
	 * Создает сделку для номера телефона в указанной воронке
	 * Вызывается только если для номера еще нет сделки
	 * @param sourceFields - при связи по номеру (account/contact): UF_CRM_1765188062323=540 и UF_CRM_1759840409223=ссылка на форму
	 * @param funnelId - воронка Bitrix (14 по умолчанию; 9 — воронка Авито для линии Мегафон Авито 79250287580)
	 */
	private async createDealForPhone(
		contactId: string,
		phoneNumber: string,
		callId: string,
		bitrixCallId: string, // Может быть 'pending' если звонок еще не создан
		webhookData: Record<string, string> | undefined,
		callEntity: CallEntity,
		job: Job,
		sourceFields?: Record<string, unknown>,
		funnelId: number = 14,
	): Promise<string | null> {
		await job.log(`[BITRIX] Создание сделки в воронке ${funnelId}...`);

		// Стадия: для воронки 9 (Авито) — C9:NEW / C9:PREPARATION, для 14 — C14:NEW / C14:PREPARATION
		const stageId =
			funnelId === 9
				? callEntity.user?.bitrixId
					? 'C9:PREPARATION'
					: 'C9:NEW'
				: callEntity.user?.bitrixId
					? 'C14:PREPARATION'
					: 'C14:NEW';
		await job.log(
			`[BITRIX] Стадия: ${stageId} (user.bitrixId: ${callEntity.user?.bitrixId || 'нет'})`,
		);

		// Применяем маппинг полей Mango → Bitrix (если есть данные webhook)
		const mappedFields: Record<string, unknown> =
			webhookData && Object.keys(webhookData).length > 0
				? this.mappingUtils.applyMangoToBitrixMapping(
						webhookData,
						this.phoneUtils.formatPhoneNumber.bind(this.phoneUtils),
					)
				: {};

		if (Object.keys(mappedFields).length > 0) {
			await job.log(`[МАППИНГ] ✓ Замапплено полей: ${Object.keys(mappedFields).length}`);
		}

		// Определяем ответственного: используем user.bitrixId если есть, иначе BITRIX_ASSIGNED_BY_FALLBACK_ID
		const assignedById = callEntity.user?.bitrixId || BITRIX_ASSIGNED_BY_FALLBACK_ID;

		// Источник при создании: если переданы sourceFields (связь по номеру) — ставим 540 и ссылку, иначе не задаём
		if (sourceFields && Object.keys(sourceFields).length > 0) {
			await job.log(
				`[BITRIX] Источник при создании: UF_CRM_1765188062323 и UF_CRM_1759840409223 из связи по номеру`,
			);
		} else {
			await job.log(`[BITRIX] Источник при создании не задаём`);
		}

		// Формируем поля сделки: маппинг + обязательные поля + опционально источник и ссылка при связи
		const dealFields: Record<string, unknown> = {
			...mappedFields,
			...(sourceFields || {}),
			TITLE: UNLINKED_CALL_DEAL_TITLE,
			CATEGORY_ID: funnelId,
			STAGE_ID: stageId,
			CONTACT_ID: contactId,
			ASSIGNED_BY_ID: assignedById, // Заполняем ответственного напрямую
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
	 * Привязывает звонок к сделке через обновление активности
	 * Звонок уже привязан к контакту, теперь привязываем и к сделке
	 * В Bitrix24: OWNER_TYPE_ID: 1=Lead, 2=Deal, 3=Contact, 4=Company
	 */
	async attachCallToDeal(bitrixCallId: string, dealId: string, job?: Job): Promise<void> {
		try {
			const logMessage = (message: string) => {
				if (job) {
					job.log(message);
				} else {
					this.logger.log(message);
				}
			};

			await logMessage(
				`[BITRIX] Привязка звонка к сделке: callId=${bitrixCallId}, dealId=${dealId}`,
			);

			// Ищем активность звонка по ORIGIN_ID (это CALL_ID из telephony.externalcall.register)
			const activityList = await this.bitrixService.restCall<{
				result: Array<{
					ID: string;
					OWNER_TYPE_ID: number;
					OWNER_ID: string;
					SUBJECT: string;
				}>;
			}>('crm.activity.list', {
				filter: {
					PROVIDER_ID: 'VOXIMPLANT_CALL',
					PROVIDER_TYPE_ID: 'CALL',
					ORIGIN_ID: bitrixCallId,
				},
				select: ['ID', 'OWNER_TYPE_ID', 'OWNER_ID', 'SUBJECT'],
			});

			if (!activityList?.result || activityList.result.length === 0) {
				await logMessage(
					`[BITRIX] Не найдена активность для звонка ${bitrixCallId}, пропускаем привязку к сделке`,
				);
				this.logger.warn(`Activity not found for call ${bitrixCallId}`);
				return;
			}

			const activity = activityList.result[0];
			const activityId = activity.ID;
			const contactId = activity.OWNER_ID; // ID контакта, к которому уже привязан звонок

			// Обновляем активность, добавляя привязку к сделке через BINDINGS
			// В Bitrix24 активность может быть привязана к нескольким сущностям
			await this.bitrixService.restCall<unknown>('crm.activity.update', {
				id: activityId,
				fields: {
					BINDINGS: [
						{
							OWNER_TYPE_ID: 3, // Contact (уже привязан)
							OWNER_ID: contactId,
						},
						{
							OWNER_TYPE_ID: 2, // Deal (добавляем)
							OWNER_ID: dealId,
						},
					],
				},
			});

			await logMessage(`[BITRIX] ✓ Звонок привязан к сделке ${dealId}`);
			this.logger.log(`Call ${bitrixCallId} attached to deal ${dealId}`);
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : String(error);
			if (job) {
				await job.log(`[BITRIX] Ошибка привязки звонка к сделке: ${errorMessage}`);
			}
			this.logger.warn(`Failed to attach call to deal: ${error}`);
			// Не прерываем процесс, так как звонок уже привязан к контакту
		}
	}
}
