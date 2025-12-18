import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, AccountEntity, BitrixService } from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import { isInternalPhoneNumber } from '@ets/config';
import { BitrixPhoneUtils } from '../utils/bitrix-phone.utils';
import { BitrixMappingUtils } from '../utils/bitrix-mapping.utils';
import { BitrixCallHandlerService } from './bitrix-call-handler.service';

/**
 * Сервис для обработки сделок в контексте Bitrix интеграции
 */
@Injectable()
export class BitrixDealHandlerService {
	private readonly logger = new Logger(BitrixDealHandlerService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
		private readonly phoneUtils: BitrixPhoneUtils,
		private readonly mappingUtils: BitrixMappingUtils,
		private readonly callHandler: BitrixCallHandlerService,
	) {}

	/**
	 * Создает сделку в Битрикс24 из звонка Mango
	 */
	@CreateRequestContext()
	async createDealFromMangoCall(job: Job): Promise<void> {
		const data = job.data as Record<string, string>;

		try {
			await job.log(`[НАЧАЛО] Обработка webhook от Mango`);
			await job.log(
				`[ДАННЫЕ] Получены данные: callId=${data.callId || 'НЕТ'}, callerNumber=${data.callerNumber || 'НЕТ'}`,
			);
			await job.log(`[ДАННЫЕ] Полный JSON: ${JSON.stringify(data, null, 2)}`);

			// Форматируем номер телефона
			const phoneRaw = data.callerNumber || data.number;
			if (!phoneRaw) {
				await job.log(`[ОШИБКА] Отсутствует номер телефона в данных webhook`);
				return;
			}

			const phone = this.phoneUtils.formatPhoneNumber(phoneRaw);
			if (!phone) {
				await job.log(`[ОШИБКА] Невалидный формат номера: ${phoneRaw}`);
				return;
			}

			await job.log(`[ТЕЛЕФОН] Отформатирован: ${phoneRaw} → ${phone}`);

			// Ищем последний звонок за час
			const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
			const callEntity = await this.em
				.getRepository(CallEntity)
				.findOne(
					{ phoneNumber: phone, dateCreate: { $gte: oneHourAgo } },
					{ populate: ['user'], orderBy: { dateCreate: 'DESC' } },
				);

			if (callEntity) {
				await job.log(`[БД] Найден звонок: id=${callEntity.id}`);

				// Обновляем поле mango данными из webhook
				callEntity.mango = data;
				await this.em.persistAndFlush(callEntity);
				await job.log(`[БД] ✓ Данные Mango сохранены в CallEntity.mango`);
			} else {
				await job.log(`[БД] Звонок НЕ найден в БД`);
			}

			const assignedById = callEntity?.user?.bitrixId || 992;
			await job.log(`[ОТВЕТСТВЕННЫЙ] ${assignedById}`);

			// Проверяем связь с ContactPerson/Account
			const isInDatabase = await this.phoneUtils.isPhoneInDatabase(phone);
			await job.log(
				`[БД] Номер связан с ContactPerson/Account: ${isInDatabase ? 'ДА' : 'НЕТ'}`,
			);

			if (isInDatabase) {
				await job.log(`[ПРОПУСК] Операции с Bitrix пропускаются`);
				return;
			}

			// Если есть CallEntity - делегируем в callHandler
			if (callEntity) {
				await job.log(`[BITRIX] Делегируем в processUnlinkedCall...`);
				await this.callHandler.processUnlinkedCall(callEntity.id, job, data);
				return;
			}

			// Старая логика (legacy) - если CallEntity не найден
			await this.processLegacyMangoCall(data, phone, assignedById, callEntity, job);
		} catch (error) {
			await job.log(`[ОШИБКА] ${error.message}`);
			throw error;
		}
	}

	/**
	 * Legacy логика обработки Mango звонков (когда CallEntity не найден)
	 */
	private async processLegacyMangoCall(
		data: Record<string, string>,
		phone: string,
		assignedById: number,
		callEntity: CallEntity | null,
		job: Job,
	): Promise<void> {
		await job.log(`[БД] CallEntity не найден, используем старую логику...`);

		// Проверка дубликатов
		const callId = data.callId;
		if (callId) {
			const existingDeal = await this.bitrixService.findDealByMangoCallId(callId);
			if (existingDeal) {
				await this.updateExistingDeal(existingDeal, data, callEntity, assignedById, job);
				return;
			}
		}

		// Создаем/находим контакт
		const contactId = await this.findOrCreateContactLegacy(phone, assignedById, job);
		if (!contactId) {
			return;
		}

		// Создаем сделку с маппингом
		await this.createDealWithMapping(data, phone, contactId, assignedById, callEntity, job);
	}

	/**
	 * Обновляет существующую сделку
	 */
	private async updateExistingDeal(
		dealId: string,
		data: Record<string, string>,
		callEntity: CallEntity | null,
		assignedById: number,
		job: Job,
	): Promise<void> {
		await job.log(`[ДЕДУПЛИКАЦИЯ] Сделка ${dealId} существует. Обновляем...`);

		const deal = await this.bitrixService.getDealById(dealId);
		if (deal) {
			const newComment = `${deal.COMMENTS || ''}\n\n--- Повторный webhook (${new Date().toISOString()}) ---\n${JSON.stringify(data, null, 2)}`;
			await this.bitrixService.updateDeal(dealId, { fields: { COMMENTS: newComment } });
			await job.log(`[BITRIX] ✓ Сделка обновлена`);

			if (callEntity?.linkRecord && deal?.CONTACT_ID) {
				await this.callHandler.uploadCallRecordToBitrix(
					callEntity,
					deal.CONTACT_ID,
					assignedById,
				);
				await job.log(`[ЗАПИСЬ] ✓ Запись загружена`);
			}
		}

		await job.log(`[ЗАВЕРШЕНО] Обработка завершена (дубликат)`);
	}

	/**
	 * Находит или создает контакт (legacy логика)
	 */
	private async findOrCreateContactLegacy(
		phone: string,
		assignedById: number,
		job: Job,
	): Promise<string | null> {
		const existingContact = await this.bitrixService.findContactByPhone(phone);

		if (existingContact) {
			await job.log(`[BITRIX] ✓ Контакт найден: ID=${existingContact.id}`);
			return existingContact.id;
		}

		await job.log(`[BITRIX] Создание нового контакта...`);
		const contactFields = {
			PHONE: [{ VALUE: phone, VALUE_TYPE: 'WORK' }],
			NAME: `Клиент ${phone}`,
			ASSIGNED_BY_ID: 992,
		};

		const createResult = await this.bitrixService.createContact({ fields: contactFields });

		if (createResult?.result) {
			await job.log(`[BITRIX] ✓ Создан контакт: ID=${createResult.result}`);
			return String(createResult.result);
		}

		await job.log(`[ОШИБКА] Не удалось создать контакт`);
		return null;
	}

	/**
	 * Создает сделку с применением маппинга
	 */
	private async createDealWithMapping(
		data: Record<string, string>,
		phone: string,
		contactId: string,
		assignedById: number,
		callEntity: CallEntity | null,
		job: Job,
	): Promise<void> {
		await job.log(`[МАППИНГ] Применение маппинга...`);
		const mappedFields = this.mappingUtils.applyMangoToBitrixMapping(
			data,
			this.phoneUtils.formatPhoneNumber.bind(this.phoneUtils),
		);
		await job.log(`[МАППИНГ] ✓ Замапплено полей: ${Object.keys(mappedFields).length}`);

		const dealFields: any = {
			...mappedFields,
			STAGE_ID: 'NEW',
			COMMENTS: `Звонок манго\n\n${JSON.stringify(data, null, 2)}`,
			CONTACT_ID: contactId,
			ASSIGNED_BY_ID: 992,
		};

		// Передаем user.bitrixId в кастомное поле только если он существует
		if (callEntity?.user?.bitrixId) {
			dealFields.UF_CRM_1765458042 = callEntity.user.bitrixId;
		}

		// Fallback значения если не заполнены через маппинг
		if (!dealFields.TITLE) {
			dealFields.TITLE = `Звонок манго - ${phone}`;
		}
		if (!dealFields.CATEGORY_ID) {
			dealFields.CATEGORY_ID = 1;
		}
		if (!dealFields.PHONE) {
			dealFields.PHONE = [{ VALUE: phone, VALUE_TYPE: 'WORK' }];
		}

		await job.log(`[BITRIX] Создание сделки...`);
		const result = await this.bitrixService.createDeal({ fields: dealFields });

		if (result?.result) {
			await job.log(`[BITRIX] ✓ Сделка создана: ID=${result.result}`);

			if (callEntity?.linkRecord) {
				await this.callHandler.uploadCallRecordToBitrix(
					callEntity,
					contactId,
					assignedById,
				);
				await job.log(`[ЗАПИСЬ] ✓ Запись загружена`);
			}

			await job.log(`[ЗАВЕРШЕНО] ✓ Успешно завершено`);
		} else {
			await job.log(`[ОШИБКА] Не удалось создать сделку`);
		}
	}

	/**
	 * Создает сделку из запроса обратного звонка (callback ext 755)
	 */
	@CreateRequestContext()
	async createDealFromCallbackRequest(job: Job): Promise<void> {
		const data = job.data;

		try {
			await job.log(`[НАЧАЛО] Обработка обратного перезвона (callback)`);
			await job.log(`[ДАННЫЕ] callId=${data.callId}, phone=${data.phone}, ext=${data.ext}`);
			await job.log(`[ДАННЫЕ] Полный JSON: ${JSON.stringify(data, null, 2)}`);

			const formattedPhone = this.phoneUtils.formatPhoneNumber(data.phone);
			if (!formattedPhone) {
				await job.log(`[ОШИБКА] Невалидный формат телефона: ${data.phone}`);
				return;
			}

			await job.log(`[ТЕЛЕФОН] Отформатирован: ${data.phone} → ${formattedPhone}`);

			// Проверяем, что номер не внутренний (меньше 11 цифр)
			if (isInternalPhoneNumber(formattedPhone)) {
				await job.log(
					`[ПРОПУСК] Номер ${formattedPhone} является внутренним (меньше 11 цифр), пропускаем отправку в Bitrix`,
				);
				this.logger.log(
					`Phone ${formattedPhone} is internal (less than 11 digits), skipping Bitrix processing`,
				);
				return;
			}

			// Загружаем CallEntity
			const callEntity = await this.em
				.getRepository(CallEntity)
				.findOne({ id: data.callId }, { populate: ['user'] });

			if (!callEntity) {
				await job.log(`[ОШИБКА] Звонок не найден: callId=${data.callId}`);
				return;
			}

			await job.log(`[БД] Найден звонок: id=${callEntity.id}`);

			// Выводим CallEntity
			await job.log(`[CALL_ENTITY] ${JSON.stringify(callEntity)}`);

			const assignedById = callEntity.user?.bitrixId || 992;
			await job.log(`[ОТВЕТСТВЕННЫЙ] ${assignedById}`);

			// Проверяем связь
			const isInDatabase = await this.phoneUtils.isPhoneInDatabase(formattedPhone);
			await job.log(`[БД] Номер в ContactPhoneEntity: ${isInDatabase ? 'ДА' : 'НЕТ'}`);

			if (isInDatabase) {
				await job.log(`[ПРОПУСК] Операции с Bitrix пропускаются`);
				return;
			}

			await job.log(`[BITRIX] Начинаем обработку в Bitrix...`);

			// Находим/создаем контакт
			const contactId = await this.findOrCreateContactLegacy(
				formattedPhone,
				assignedById,
				job,
			);
			if (!contactId) {
				return;
			}

			// Создаем сделку
			const dealFields: any = {
				TITLE: `Заказ обратного звонка - ${formattedPhone}`,
				CATEGORY_ID: 1,
				STAGE_ID: 'NEW',
				COMMENTS: `Заказ обратного звонка\n\n${JSON.stringify(data, null, 2)}`,
				PHONE: [{ VALUE: formattedPhone, VALUE_TYPE: 'WORK' }],
				CONTACT_ID: contactId,
				ASSIGNED_BY_ID: 992,
			};

			// Передаем user.bitrixId в кастомное поле только если он существует
			if (callEntity.user?.bitrixId) {
				dealFields.UF_CRM_1765458042 = callEntity.user.bitrixId;
			}

			await job.log(`[BITRIX] Создание сделки...`);
			const result = await this.bitrixService.createDeal({ fields: dealFields });

			if (result?.result) {
				await job.log(`[BITRIX] ✓ Сделка создана: ID=${result.result}`);

				if (callEntity.linkRecord) {
					await this.callHandler.uploadCallRecordToBitrix(
						callEntity,
						contactId,
						assignedById,
					);
					await job.log(`[ЗАПИСЬ] ✓ Запись загружена`);
				}

				await job.log(`[ЗАВЕРШЕНО] ✓ Успешно`);
			} else {
				await job.log(`[ОШИБКА] Не удалось создать сделку`);
			}
		} catch (error) {
			await job.log(`[ОШИБКА] ${error.message}`);
			throw error;
		}
	}

	/**
	 * Создает сделку в Битрикс24 из события Mango по Account
	 */
	@CreateRequestContext()
	async createDealFromMangoAccount(job: Job): Promise<void> {
		const { accountId } = job.data as { accountId: number };

		try {
			await job.log(`[НАЧАЛО] Обработка события Mango для Account`);
			await job.log(`[ДАННЫЕ] accountId=${accountId}`);

			// Загружаем AccountEntity
			const accountEntity = await this.em
				.getRepository(AccountEntity)
				.findOne({ id: accountId });

			if (!accountEntity) {
				await job.log(`[ОШИБКА] Account не найден: id=${accountId}`);
				return;
			}

			await job.log(
				`[БД] Найден account: id=${accountEntity.id}, phone=${accountEntity.phone}`,
			);

			const phone = accountEntity.phone;
			if (!phone) {
				await job.log(`[ОШИБКА] У Account отсутствует телефон`);
				return;
			}

			const formattedPhone = this.phoneUtils.formatPhoneNumber(phone);
			if (!formattedPhone) {
				await job.log(`[ОШИБКА] Невалидный формат телефона: ${phone}`);
				return;
			}

			await job.log(`[ТЕЛЕФОН] Отформатирован: ${phone} → ${formattedPhone}`);

			// Проверяем, что номер не внутренний
			if (isInternalPhoneNumber(formattedPhone)) {
				await job.log(`[ПРОПУСК] Номер ${formattedPhone} является внутренним`);
				return;
			}

			const mangoData = (accountEntity.mango as Record<string, string>) || {};
			await job.log(`[MANGO] Данные: ${JSON.stringify(mangoData, null, 2)}`);

			// Проверяем связь с ContactPerson
			const isInDatabase = await this.phoneUtils.isPhoneInDatabase(formattedPhone);
			await job.log(`[БД] Номер связан с ContactPerson: ${isInDatabase ? 'ДА' : 'НЕТ'}`);

			if (isInDatabase) {
				await job.log(`[ПРОПУСК] Операции с Bitrix пропускаются`);
				return;
			}

			// Находим/создаем контакт
			const contactId = await this.findOrCreateContactLegacy(formattedPhone, 17, job);
			if (!contactId) {
				return;
			}

			// Применяем маппинг Mango → Bitrix
			let mappedFields: Record<string, unknown> = {};
			if (Object.keys(mangoData).length > 0) {
				await job.log(`[МАППИНГ] Применение маппинга полей Mango → Bitrix...`);
				mappedFields = this.mappingUtils.applyMangoToBitrixMapping(
					mangoData,
					this.phoneUtils.formatPhoneNumber.bind(this.phoneUtils),
				);
				await job.log(`[МАППИНГ] ✓ Замапплено полей: ${Object.keys(mappedFields).length}`);
			}

			// Формируем поля сделки
			const dealFields: Record<string, unknown> = {
				...mappedFields,
				TITLE: `Звонок манго (Account) - ${formattedPhone}`,
				CATEGORY_ID: 1,
				STAGE_ID: 'NEW',
				COMMENTS: `Звонок манго по Account\nAccount ID: ${accountEntity.id}\n\n${JSON.stringify(mangoData, null, 2)}`,
				PHONE: [{ VALUE: formattedPhone, VALUE_TYPE: 'WORK' }],
				CONTACT_ID: contactId,
				ASSIGNED_BY_ID: 992,
			};

			await job.log(`[BITRIX] Создание сделки...`);
			const result = await this.bitrixService.createDeal({ fields: dealFields });

			if (result?.result) {
				await job.log(`[BITRIX] ✓ Сделка создана: ID=${result.result}`);
				await job.log(`[ЗАВЕРШЕНО] ✓ Успешно`);
			} else {
				await job.log(`[ОШИБКА] Не удалось создать сделку`);
			}
		} catch (error) {
			await job.log(`[ОШИБКА] ${error.message}`);
			throw error;
		}
	}
}
