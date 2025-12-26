import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	CallEntity,
	AccountEntity,
	BitrixService,
	ClientEntity,
	ClientRepository,
	ClientStatDayEntity,
} from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	isInternalPhoneNumber,
	getBitrixClientTypeValueFromTypeServiceIds,
	BITRIX_ASSIGNED_BY_FALLBACK_ID,
} from '@ets/config';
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
				callEntity.mango = data as unknown as Record<string, unknown>;
				// Явно помечаем сущность для сохранения (важно для JSONB полей)
				this.em.persist(callEntity);
				await this.em.flush();
				await job.log(`[БД] ✓ Данные Mango сохранены в CallEntity.mango`);
			} else {
				await job.log(`[БД] Звонок НЕ найден в БД`);
			}

			const assignedById = callEntity?.user?.bitrixId || BITRIX_ASSIGNED_BY_FALLBACK_ID;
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
			ASSIGNED_BY_ID: BITRIX_ASSIGNED_BY_FALLBACK_ID,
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
	 * Определяет тип звонка/источник для поля UF_CRM_1765188062323
	 * 470 = "Звонок манго (Авито)" (number: 74996382499)
	 * 472 = "Звонок манго (Директ)" (number: 74952152355)
	 * 474 = "Звонок манго (Qwep)" (number: 74953748141)
	 * 464 = "Звонок манго" (если есть данные mango, но номер не один из трех)
	 */
	private async determineMangoCallType(
		mangoData: Record<string, string | unknown> | undefined,
		job: Job,
	): Promise<number> {
		if (!mangoData || Object.keys(mangoData).length === 0) {
			await job.log(`[ТИП ЗВОНКА] Данные Mango отсутствуют, тип не определен`);
			return 464; // По умолчанию "Звонок манго"
		}

		const mangoNumber = mangoData.number ? String(mangoData.number) : undefined;

		if (mangoNumber === '74952152355') {
			// 7 (495) 215-23-55 - Я.Директ
			await job.log(`[ТИП ЗВОНКА] Определен как "Звонок манго (Директ)" (472)`);
			return 472;
		} else if (mangoNumber === '74953748141') {
			// 7 (495) 374-81-41 - Реклама.Qwep
			await job.log(`[ТИП ЗВОНКА] Определен как "Звонок манго (Qwep)" (474)`);
			return 474;
		} else if (mangoNumber === '74996382499') {
			// 7 (499) 638-24-99 - Авито
			await job.log(`[ТИП ЗВОНКА] Определен как "Звонок манго (Авито)" (470)`);
			return 470;
		} else {
			// Есть данные mango, но номер отсутствует или не один из трех
			await job.log(`[ТИП ЗВОНКА] Определен как "Звонок манго" (464)`);
			return 464;
		}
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

		// Определяем тип звонка Mango
		const callTypeValue = await this.determineMangoCallType(data, job);

		const dealFields: any = {
			...mappedFields,
			STAGE_ID: 'NEW',
			COMMENTS: `Звонок манго\n\n${JSON.stringify(data, null, 2)}`,
			CONTACT_ID: contactId,
			ASSIGNED_BY_ID: BITRIX_ASSIGNED_BY_FALLBACK_ID,
			UF_CRM_1765188062323: callTypeValue, // Тип звонка/источник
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

			const assignedById = callEntity.user?.bitrixId || BITRIX_ASSIGNED_BY_FALLBACK_ID;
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
				ASSIGNED_BY_ID: BITRIX_ASSIGNED_BY_FALLBACK_ID,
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

			// Определяем тип звонка Mango
			const callTypeValue = await this.determineMangoCallType(mangoData, job);

			// Формируем поля сделки
			const dealFields: Record<string, unknown> = {
				...mappedFields,
				TITLE: `Звонок манго (Account) - ${formattedPhone}`,
				CATEGORY_ID: 1,
				STAGE_ID: 'NEW',
				COMMENTS: `Звонок манго по Account\nAccount ID: ${accountEntity.id}\n\n${JSON.stringify(mangoData, null, 2)}`,
				PHONE: [{ VALUE: formattedPhone, VALUE_TYPE: 'WORK' }],
				CONTACT_ID: contactId,
				ASSIGNED_BY_ID: BITRIX_ASSIGNED_BY_FALLBACK_ID,
				UF_CRM_1765188062323: callTypeValue, // Тип звонка/источник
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

	/**
	 * Обрабатывает webhook событие обновления сделки от Bitrix24
	 */
	@CreateRequestContext()
	async handleDealWebhookEvent(job: Job): Promise<void> {
		const payload = job.data.payload as Record<string, unknown>;

		try {
			this.logger.log(
				`[WEBHOOK] Обработка события обновления сделки: ${JSON.stringify(payload, null, 2)}`,
			);

			// Получаем ID сделки из payload
			// Bitrix webhook обычно содержит ID в поле data[FIELDS][ID] или просто ID
			const dealId = this.extractDealIdFromPayload(payload);
			if (!dealId) {
				this.logger.warn(`[WEBHOOK] Не удалось извлечь ID сделки из payload`);
				return;
			}

			this.logger.log(`[WEBHOOK] ID сделки: ${dealId}`);

			// Находим клиента по dealId через репозиторий
			const clientRepository = this.em.getRepository(ClientEntity) as ClientRepository;
			const client = await clientRepository.findByDealId(dealId);
			if (!client) {
				this.logger.log(`[WEBHOOK] Клиент не найден для сделки ${dealId}`);
				return;
			}

			this.logger.log(`[WEBHOOK] Найден клиент: id=${client.id}`);

			// Получаем текущую сделку из Bitrix
			const deal = await this.bitrixService.getDealById(dealId);
			if (!deal) {
				this.logger.warn(`[WEBHOOK] Сделка ${dealId} не найдена в Bitrix`);
				return;
			}

			const currentAssignedById = Number(deal.ASSIGNED_BY_ID);
			let currentCategoryId = Number(deal.CATEGORY_ID);
			const previousAssignedById = client.bitrix?.assignedById ?? null;
			const previousCategoryId = client.bitrix?.dealTypeId
				? Number(client.bitrix.dealTypeId.split('|')[0])
				: null;

			this.logger.log(
				`[WEBHOOK] Ответственный: предыдущий=${previousAssignedById}, текущий=${currentAssignedById}`,
			);
			this.logger.log(
				`[WEBHOOK] Воронка: предыдущая=${previousCategoryId}, текущая=${currentCategoryId}`,
			);

			// Проверяем, изменился ли ответственный на BITRIX_ASSIGNED_BY_FALLBACK_ID
			if (
				currentAssignedById === BITRIX_ASSIGNED_BY_FALLBACK_ID &&
				previousAssignedById !== BITRIX_ASSIGNED_BY_FALLBACK_ID
			) {
				this.logger.log(
					`[WEBHOOK] Ответственный изменился на ${BITRIX_ASSIGNED_BY_FALLBACK_ID}, перекидываем в воронку 16`,
				);

				// Определяем стадию на основе условий
				const stageId = await this.determineStageForFunnel16(client);
				this.logger.log(`[WEBHOOK] Определена стадия для воронки 16: ${stageId}`);

				// Перекидываем сделку в воронку 16 на определенную стадию
				await this.bitrixService.updateDeal(dealId, {
					fields: {
						CATEGORY_ID: 16,
						STAGE_ID: stageId,
					},
				});

				this.logger.log(`[WEBHOOK] ✓ Сделка перекинута в воронку 16 на этап ${stageId}`);

				// Обновляем currentCategoryId после перекидывания
				currentCategoryId = 16;

				// Обновляем dealTypeId в формате "текущая|новая" (например "12|16")
				const newDealTypeId = previousCategoryId
					? `${previousCategoryId}|16`
					: currentCategoryId !== 16
						? `${currentCategoryId}|16`
						: '16';

				// Обновляем данные клиента
				if (!client.bitrix) {
					client.bitrix = {
						dealId,
						assignedById: currentAssignedById,
						stageId,
						dealTypeId: newDealTypeId,
					};
				} else {
					client.bitrix = {
						...client.bitrix,
						dealId,
						assignedById: currentAssignedById,
						stageId,
						dealTypeId: newDealTypeId,
					};
				}

				await this.em.persistAndFlush(client);
				this.logger.log(`[WEBHOOK] ✓ Обновлен dealTypeId: ${newDealTypeId}`);
			} else {
				// Обновляем только dealTypeId для отслеживания изменений воронки
				let dealTypeId = client.bitrix?.dealTypeId;

				if (currentCategoryId !== previousCategoryId) {
					// Воронка изменилась, обновляем dealTypeId
					if (dealTypeId) {
						// Добавляем новую воронку к существующей истории
						const history = dealTypeId.split('|');
						if (!history.includes(String(currentCategoryId))) {
							dealTypeId = `${dealTypeId}|${currentCategoryId}`;
						}
					} else {
						// Первое сохранение, создаем запись
						dealTypeId = previousCategoryId
							? `${previousCategoryId}|${currentCategoryId}`
							: String(currentCategoryId);
					}

					// Обновляем данные клиента
					client.bitrix = {
						...client.bitrix,
						dealId,
						assignedById: currentAssignedById,
						stageId: deal.STAGE_ID as string,
						dealTypeId,
					};

					await this.em.persistAndFlush(client);
					this.logger.log(`[WEBHOOK] ✓ Обновлен dealTypeId: ${dealTypeId}`);
				} else {
					// Обновляем только базовые поля без изменения dealTypeId
					// Если dealTypeId еще не установлен, устанавливаем текущую воронку
					if (!client.bitrix) {
						client.bitrix = {
							dealId,
							assignedById: currentAssignedById,
							stageId: deal.STAGE_ID as string,
							dealTypeId: String(currentCategoryId),
						};
					} else {
						client.bitrix = {
							...client.bitrix,
							dealId,
							assignedById: currentAssignedById,
							stageId: deal.STAGE_ID as string,
							dealTypeId: client.bitrix.dealTypeId || String(currentCategoryId),
						};
					}

					await this.em.persistAndFlush(client);
					this.logger.log(`[WEBHOOK] ✓ Обновлены базовые поля сделки`);
				}
			}
		} catch (error) {
			this.logger.error(`[WEBHOOK] Ошибка обработки webhook события:`, error);
			throw error;
		}
	}

	/**
	 * Извлекает ID сделки из payload webhook
	 */
	private extractDealIdFromPayload(payload: Record<string, unknown>): string | null {
		// Bitrix webhook может иметь разную структуру
		// Попробуем несколько вариантов
		if (payload.data && typeof payload.data === 'object') {
			const data = payload.data as Record<string, unknown>;
			if (data.FIELDS && typeof data.FIELDS === 'object') {
				const fields = data.FIELDS as Record<string, unknown>;
				if (fields.ID) {
					return String(fields.ID);
				}
			}
			if (data.ID) {
				return String(data.ID);
			}
		}

		// Прямой доступ к ID
		if (payload.ID) {
			return String(payload.ID);
		}

		// Попробуем найти в любом вложенном объекте
		const findId = (obj: unknown): string | null => {
			if (typeof obj !== 'object' || obj === null) {
				return null;
			}

			const record = obj as Record<string, unknown>;
			if (record.ID) {
				return String(record.ID);
			}

			for (const value of Object.values(record)) {
				const found = findId(value);
				if (found) {
					return found;
				}
			}

			return null;
		};

		return findId(payload);
	}

	/**
	 * Определяет стадию для воронки 16 на основе условий клиента
	 *
	 * Логика распределения:
	 * - C16:PREPARATION - Если была продажа хоть когда-нибудь или потенциал >=100.000 (статус не разовый id 9 и тип не Спецтехника)
	 * - C16:PREPAYMENT_INVOIC - Если не подходит под первое условие, то если тип СТО или Аггрегатная
	 * - C16:UC_2NBPFU - Если не подходит под первое условие, то если тип Магазин или Автопарк
	 * - C16:EXECUTING - Остальные
	 */
	private async determineStageForFunnel16(client: ClientEntity): Promise<string> {
		// Популируем необходимые связи
		await this.em.populate(client, [
			'clientTypeServices',
			'clientTypeServices.typeService',
			'status',
		]);

		// Получаем тип клиента
		const clientTypeValue = this.getBitrixClientTypeValue(client);
		const isSpecialTech = clientTypeValue === 510; // Спецтехника

		// Проверяем наличие продаж когда-либо
		const hasSalesEver = await this.hasClientSalesEver(client.id);

		// Получаем потенциал
		const potential = client.potential ?? 0;

		// Проверка статуса разовый (id 9)
		const isRazovyi = client.status?.id === 9;

		// Первое условие: C16:PREPARATION
		// Если была продажа хоть когда-нибудь или потенциал >=100.000 (статус не разовый id 9 и тип не Спецтехника)
		if ((hasSalesEver || potential >= 100000) && !isRazovyi && !isSpecialTech) {
			return 'C16:PREPARATION';
		}

		// Второе условие: C16:PREPAYMENT_INVOIC
		// Если тип СТО (478) или Аггрегатная (476)
		if (clientTypeValue === 478 || clientTypeValue === 476) {
			return 'C16:PREPAYMENT_INVOIC';
		}

		// Третье условие: C16:UC_2NBPFU
		// Если тип Магазин (480) или Автопарк (482)
		if (clientTypeValue === 480 || clientTypeValue === 482) {
			return 'C16:UC_2NBPFU';
		}

		// Остальные: C16:EXECUTING
		return 'C16:EXECUTING';
	}

	/**
	 * Получает тип клиента в формате Bitrix
	 */
	private getBitrixClientTypeValue(client: ClientEntity): number | null {
		const services = client.clientTypeServices?.isInitialized()
			? client.clientTypeServices.getItems()
			: [];

		if (services.length === 0) return null;

		const ids = new Set<number>();
		for (const s of services) {
			const typeId = s.typeService?.id;
			if (typeof typeId === 'number') {
				ids.add(typeId);
			}
		}

		return getBitrixClientTypeValueFromTypeServiceIds(ids);
	}

	/**
	 * Проверяет наличие продаж у клиента когда-либо
	 */
	private async hasClientSalesEver(clientId: number): Promise<boolean> {
		// Проверяем через ClientStatDayEntity наличие записей с saleSum > 0
		// Используем raw SQL для проверки числового значения в numeric поле
		const result = await this.em
			.createQueryBuilder(ClientStatDayEntity, 'stat')
			.where(
				`stat.company_department_id = ? AND stat.sale_sum IS NOT NULL AND CAST(stat.sale_sum AS NUMERIC) > 0`,
				[clientId],
			)
			.getCount();

		return result > 0;
	}
}
