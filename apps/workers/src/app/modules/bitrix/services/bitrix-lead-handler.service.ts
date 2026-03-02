import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, BitrixService, CallEntity } from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import { BITRIX_ASSIGNED_BY_FALLBACK_ID } from '@ets/config';
import { BitrixCallHandlerService } from './bitrix-call-handler.service';

/**
 * Сервис для обработки лидов в контексте Bitrix интеграции
 */
@Injectable()
export class BitrixLeadHandlerService {
	private readonly logger = new Logger(BitrixLeadHandlerService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
		private readonly callHandler: BitrixCallHandlerService,
	) {}

	/**
	 * Создает сделку в Битрикс24 из регистрации на сайте
	 * ОТКЛЮЧЕНО: заявки «Регистрация на сайте - <номер>» создавать не нужно
	 */
	@CreateRequestContext()
	async createLeadFromRegistration(data: { accountId: number }): Promise<void> {
		const { accountId } = data;

		try {
			// ОТКЛЮЧЕНО: такие заявки создавать не нужно
			this.logger.log(
				`[ОТКЛЮЧЕНО] Создание сделки "Регистрация на сайте" для account ${accountId} пропущено`,
			);
			return;

			// Закомментировано: заявки «Регистрация на сайте - <номер>» создавать не нужно
			/*
			const account = await this.em.getRepository(AccountEntity).findOne(accountId, {
				populate: ['branch'],
			});

			if (!account) {
				this.logger.warn(`Account ${accountId} not found`);
				return;
			}

			const email = account.email;
			const phone = account.phone;

			let contactId: string | null = null;

			if (phone) {
				const existingContact = await this.bitrixService.findContactByPhone(phone);
				if (existingContact) {
					contactId = existingContact.id;
					this.logger.log(`Found contact ${contactId} for phone ${phone}`);
				} else {
					const contactFields: any = {
						PHONE: [{ VALUE: phone, VALUE_TYPE: 'WORK' }],
						NAME: email || phone || `Контакт ${accountId}`,
						ASSIGNED_BY_ID: BITRIX_ASSIGNED_BY_FALLBACK_ID,
					};

					if (email) {
						contactFields.EMAIL = [{ VALUE: email, VALUE_TYPE: 'WORK' }];
					}

					const contactResult = await this.bitrixService.createContact({
						fields: contactFields,
					});

					if (contactResult?.result) {
						contactId = String(contactResult.result);
						this.logger.log(`Created contact ${contactId} for phone ${phone}`);
					} else {
						this.logger.warn(`Failed to create contact for phone ${phone}`);
						return;
					}
				}
			}

			const dealFields: any = {
				TITLE: `Регистрация на сайте - ${phone || email || accountId}`,
				CATEGORY_ID: 1,
				STAGE_ID: 'NEW',
				COMMENTS: `Регистрация на сайте\nAccount ID: ${accountId}\nEmail: ${email || 'нет'}\nPhone: ${phone || 'нет'}`,
				ASSIGNED_BY_ID: BITRIX_ASSIGNED_BY_FALLBACK_ID,
				UF_CRM_1765188062323: 466, // Регистрация на сайте
			};

			if (contactId) {
				dealFields.CONTACT_ID = contactId;
			}

			if (phone) {
				dealFields.PHONE = [{ VALUE: phone, VALUE_TYPE: 'WORK' }];
			}

			if (email) {
				dealFields.EMAIL = [{ VALUE: email, VALUE_TYPE: 'WORK' }];
			}

			const result = await this.bitrixService.createDeal({ fields: dealFields });

			if (!result?.result) {
				this.logger.warn(`Failed to create deal for account ${accountId}`);
				return;
			}

			const dealId = String(result.result);
			this.logger.log(`Successfully created deal ${dealId} for account ${accountId}`);

			if (!account.bitrixInfo) {
				account.bitrixInfo = {};
			}
			account.bitrixInfo.dealId = dealId;
			await this.em.persistAndFlush(account);
			this.logger.log(`Saved dealId ${dealId} to Account.bitrixInfo.dealId`);

			if (phone) {
				await this.linkCallsToDeal(phone, dealId, accountId);
			}
			*/
		} catch (error) {
			this.logger.error(`Error creating lead from registration:`, error);
			throw error;
		}
	}

	/**
	 * Привязывает звонки к сделке и обновляет ответственного из последнего звонка
	 */
	private async linkCallsToDeal(phone: string, dealId: string, accountId: number): Promise<void> {
		try {
			// Находим все звонки с номером телефона, отсортированные по дате создания (DESC)
			const calls = await this.em.getRepository(CallEntity).find(
				{ phoneNumber: phone },
				{
					populate: ['user'],
					orderBy: { dateCreate: 'DESC' },
				},
			);

			if (calls.length === 0) {
				this.logger.log(`No calls found for phone ${phone} (account ${accountId})`);
				return;
			}

			this.logger.log(
				`Found ${calls.length} calls for phone ${phone} (account ${accountId})`,
			);

			// Привязываем все звонки к сделке
			for (const call of calls) {
				// Если у звонка уже есть bitrix.callId, привязываем к сделке
				if (call.bitrix?.callId) {
					try {
						await this.callHandler.attachCallToDeal(call.bitrix.callId, dealId);
					} catch (error) {
						this.logger.warn(
							`Failed to attach call ${call.id} to deal ${dealId}: ${error}`,
						);
					}
				}

				// Обновляем dealId в CallEntity.bitrix.dealId
				if (!call.bitrix) {
					call.bitrix = {};
				}
				call.bitrix.dealId = dealId;
			}

			await this.em.persistAndFlush(calls);
			this.logger.log(`Updated ${calls.length} calls with dealId ${dealId}`);

			// Берем последний звонок по дате (первый в отсортированном массиве)
			const lastCall = calls[0];

			// Если у последнего звонка есть user.bitrixId, обновляем сделку
			if (lastCall.user?.bitrixId) {
				try {
					await this.bitrixService.updateDeal(dealId, {
						fields: {
							ASSIGNED_BY_ID: lastCall.user.bitrixId,
						},
					});

					const account = await this.em.getRepository(AccountEntity).findOne(accountId);
					if (account) {
						if (!account.bitrixInfo) {
							account.bitrixInfo = {};
						}
						account.bitrixInfo.assignedById = lastCall.user.bitrixId;
						await this.em.persistAndFlush(account);
					}

					this.logger.log(
						`Updated deal ${dealId} assignedById to ${lastCall.user.bitrixId} from last call`,
					);
				} catch (error) {
					this.logger.warn(`Failed to update deal ${dealId} assignedById: ${error}`);
				}
			}
		} catch (error) {
			this.logger.error(`Error linking calls to deal:`, error);
			// Не прерываем процесс, так как основная задача (создание сделки) уже выполнена
		}
	}
}
