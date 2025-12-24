import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, BitrixService } from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import { BITRIX_ASSIGNED_BY_FALLBACK_ID } from '@ets/config';

/**
 * Сервис для обработки лидов в контексте Bitrix интеграции
 */
@Injectable()
export class BitrixLeadHandlerService {
	private readonly logger = new Logger(BitrixLeadHandlerService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
	) {}

	/**
	 * Создает сделку в Битрикс24 из регистрации на сайте
	 */
	@CreateRequestContext()
	async createLeadFromRegistration(data: { accountId: number }): Promise<void> {
		const { accountId } = data;

		try {
			this.logger.log(`Creating Bitrix24 deal for account ${accountId}`);

			const account = await this.em.getRepository(AccountEntity).findOne(accountId, {
				populate: ['branch'],
			});

			if (!account) {
				this.logger.warn(`Account ${accountId} not found`);
				return;
			}

			const email = account.email;
			const phone = account.phone;

			// Находим или создаем контакт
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

			// Создаем сделку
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

			if (result?.result) {
				this.logger.log(
					`Successfully created deal ${result.result} for account ${accountId}`,
				);
			} else {
				this.logger.warn(`Failed to create deal for account ${accountId}`);
			}
		} catch (error) {
			this.logger.error(`Error creating lead from registration:`, error);
			throw error;
		}
	}
}
