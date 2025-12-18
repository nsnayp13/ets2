import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, BitrixService } from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	BitrixDealCategory,
	FALLBACK_ACTIVE_STAGE_IDS,
	DEFAULT_NEW_DEAL_STAGE,
	UNLINKED_CALL_DEAL_TITLE,
	isInternalPhoneNumber,
} from '@ets/config';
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

			// Находим или создаем сделку
			const dealId = await this.findOrCreateDeal(
				contactId,
				phoneNumber,
				callId,
				bitrixCallId,
				webhookData,
				callEntity,
				job,
			);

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
	 * Находит существующую активную сделку или создает новую
	 */
	private async findOrCreateDeal(
		contactId: string,
		phoneNumber: string,
		callId: string,
		bitrixCallId: string,
		webhookData: Record<string, string> | undefined,
		callEntity: CallEntity,
		job: Job,
	): Promise<string | null> {
		const funnelId = BitrixDealCategory.MAIN_SALES;
		const activeStageIds = [...FALLBACK_ACTIVE_STAGE_IDS];

		await job.log(
			`[BITRIX] Используются активные стадии из конфига: ${activeStageIds.join(', ')}`,
		);

		// Ищем активную сделку
		await job.log(
			`[BITRIX] Поиск активной сделки для контакта ${contactId} в воронке ${funnelId}...`,
		);

		const activeDeal = await this.bitrixService.findActiveDealByContact(
			contactId,
			funnelId,
			activeStageIds,
		);

		if (activeDeal) {
			await job.log(
				`[BITRIX] ✓ Найдена активная сделка: ID=${activeDeal.id}, стадия=${activeDeal.stageId}`,
			);
			this.logger.log(`Found active deal: ${activeDeal.id} for contact ${contactId}`);
			return activeDeal.id;
		}

		// Создаем новую сделку
		await job.log(`[BITRIX] Активная сделка не найдена или сделка неактивная, создаем новую`);
		return await this.createNewDeal(
			contactId,
			phoneNumber,
			callId,
			bitrixCallId,
			funnelId,
			webhookData,
			callEntity,
			job,
		);
	}

	/**
	 * Создает новую сделку в Битриксе
	 */
	private async createNewDeal(
		contactId: string,
		phoneNumber: string,
		callId: string,
		bitrixCallId: string,
		funnelId: number,
		webhookData: Record<string, string> | undefined,
		callEntity: CallEntity,
		job: Job,
	): Promise<string | null> {
		await job.log(`[BITRIX] Создание новой сделки в воронке ${funnelId}...`);

		// Применяем маппинг полей Mango → Bitrix (если есть данные webhook)
		let mappedFields: Record<string, any> = {};
		if (webhookData && Object.keys(webhookData).length > 0) {
			await job.log(`[МАППИНГ] Применение маппинга полей Mango → Bitrix...`);
			mappedFields = this.mappingUtils.applyMangoToBitrixMapping(
				webhookData,
				this.phoneUtils.formatPhoneNumber.bind(this.phoneUtils),
			);
			await job.log(`[МАППИНГ] ✓ Замапплено полей: ${Object.keys(mappedFields).length}`);
			await job.log(`[МАППИНГ] Поля: ${JSON.stringify(Object.keys(mappedFields))}`);
		}

		// Формируем поля сделки: маппинг + обязательные поля
		const dealFields: any = {
			...mappedFields,
			TITLE: UNLINKED_CALL_DEAL_TITLE,
			CATEGORY_ID: funnelId,
			STAGE_ID: DEFAULT_NEW_DEAL_STAGE,
			CONTACT_ID: contactId,
			ASSIGNED_BY_ID: 992,
			COMMENTS: `Автоматически создана из звонка.\nТелефон: ${phoneNumber}\nCallID: ${callId}\nBitrix Call ID: ${bitrixCallId}`,
		};

		// Передаем user.bitrixId в кастомное поле только если он существует
		if (callEntity.user?.bitrixId) {
			dealFields.UF_CRM_1765458042 = callEntity.user.bitrixId;
		}

		await job.log(
			`[BITRIX] Поля сделки (с маппингом): ${JSON.stringify(Object.keys(dealFields))}`,
		);

		const createDealResult = await this.bitrixService.createDeal({
			fields: dealFields,
		});

		if (createDealResult?.result) {
			const dealId = String(createDealResult.result);
			await job.log(`[BITRIX] ✓ Создана новая сделка: ID=${dealId}`);
			this.logger.log(`Created new deal: ${dealId}`);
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

			// Шаг 3: Создаем сделку в воронке 1 (на КАЖДЫЙ звонок, без проверки существующих)
			await job.log(`[BITRIX] Создание сделки в воронке 1...`);

			// Получаем первую стадию воронки 1 (или используем fallback)
			let stageId = 'C1:NEW'; // Fallback для воронки 1
			try {
				const stages = await this.bitrixService.getDealStages(1);
				if (stages.length > 0) {
					// Берем первую стадию (обычно это "Новая сделка")
					stageId = stages[0].id;
					await job.log(`[BITRIX] Используется стадия: ${stages[0].name} (${stageId})`);
				} else {
					await job.log(`[BITRIX] Стадии не найдены, используется fallback: ${stageId}`);
				}
			} catch (error) {
				await job.log(
					`[BITRIX] Ошибка получения стадий, используется fallback: ${stageId}`,
				);
				this.logger.warn('Failed to get deal stages, using fallback:', error);
			}

			// Применяем маппинг полей из callEntity.mango (если есть)
			let mappedFields: Record<string, any> = {};
			const mangoData = (callEntity.mango as Record<string, any>) || {};

			if (Object.keys(mangoData).length > 0) {
				await job.log(`[МАППИНГ] Применение маппинга полей Mango → Bitrix...`);
				mappedFields = this.mappingUtils.applyMangoToBitrixMapping(
					mangoData,
					this.phoneUtils.formatPhoneNumber.bind(this.phoneUtils),
				);
				await job.log(`[МАППИНГ] ✓ Замапплено полей: ${Object.keys(mappedFields).length}`);
				await job.log(`[МАППИНГ] Поля: ${JSON.stringify(Object.keys(mappedFields))}`);
			}

			// Определяем значение поля UF_CRM_1765188062323 (тип звонка)
			// 470 = "Звонок манго (Авито)" (number: 74996382499)
			// 472 = "Звонок манго (Директ)" (number: 74952152355)
			// 474 = "Звонок манго (Qwep)" (number: 74953748141)
			// 464 = "Звонок манго" (если есть данные mango, но номер не один из трех)
			// 468 = "Заказ обратного перезвонка" (Asterisk ext 755)
			// 462 = "Звонок внтуренний (ни с кем не связанный)" (по умолчанию)
			let callTypeValue: number;
			const mangoNumber = mangoData?.number ? String(mangoData.number) : undefined;

			if (Object.keys(mangoData).length > 0) {
				// Есть данные от Mango, проверяем номер
				if (mangoNumber === '74952152355') {
					// 7 (495) 215-23-55 - Я.Директ
					callTypeValue = 472;
					await job.log(`[ТИП ЗВОНКА] Определен как "Звонок манго (Директ)" (472)`);
				} else if (mangoNumber === '74953748141') {
					// 7 (495) 374-81-41 - Реклама.Qwep
					callTypeValue = 474;
					await job.log(`[ТИП ЗВОНКА] Определен как "Звонок манго (Qwep)" (474)`);
				} else if (mangoNumber === '74996382499') {
					// 7 (499) 638-24-99 - Авито
					callTypeValue = 470;
					await job.log(`[ТИП ЗВОНКА] Определен как "Звонок манго (Авито)" (470)`);
				} else {
					// Есть данные mango, но номер отсутствует или не один из трех
					callTypeValue = 464;
					await job.log(`[ТИП ЗВОНКА] Определен как "Звонок манго" (464)`);
				}
			} else if (callEntity.providerId === 3 && callEntity.ext === 755) {
				// Asterisk и ext 755 = обратный звонок
				callTypeValue = 468;
				await job.log(`[ТИП ЗВОНКА] Определен как "Заказ обратного перезвонка" (468)`);
			} else {
				// По умолчанию - внутренний звонок
				callTypeValue = 462;
				await job.log(
					`[ТИП ЗВОНКА] Определен как "Звонок внтуренний (ни с кем не связанный)" (462)`,
				);
			}

			// Формируем поля сделки: маппинг + обязательные поля
			const dealFields: any = {
				...mappedFields,
				TITLE: 'Звонок',
				CATEGORY_ID: 1, // Воронка 1
				STAGE_ID: stageId,
				CONTACT_ID: contactId,
				ASSIGNED_BY_ID: 992,
				UF_CRM_1765188062323: callTypeValue, // Тип звонка
				COMMENTS: `Автоматически создана из звонка.\nТелефон: ${phoneNumber}\nCallID: ${callId}\nBitrix Call ID: ${bitrixCallId}`,
			};

			// Передаем user.bitrixId в кастомное поле только если он существует
			if (callEntity.user?.bitrixId) {
				dealFields.UF_CRM_1765458042 = callEntity.user.bitrixId;
			}

			// Если TITLE был перезаписан маппингом, оставляем его, иначе используем дефолт
			if (!dealFields.TITLE || dealFields.TITLE === '') {
				dealFields.TITLE = 'Звонок';
			}

			await job.log(
				`[BITRIX] Поля сделки (с маппингом): ${JSON.stringify(Object.keys(dealFields))}`,
			);

			const createDealResult = await this.bitrixService.createDeal({
				fields: dealFields,
			});

			if (createDealResult?.result) {
				const dealId = String(createDealResult.result);
				await job.log(`[BITRIX] ✓ Создана сделка: ID=${dealId} в воронке 1`);
				this.logger.log(`Created deal ${dealId} for unknown phone call ${callId}`);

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
				await job.log(`[ОШИБКА] Не удалось создать сделку`);
				this.logger.error('Failed to create deal in Bitrix24');
			}
		} catch (error) {
			this.logger.error('Error creating deal for unknown phone:', error);
			await job.log(`[ОШИБКА] ${error.message}`);
			throw error;
		}
	}
}
