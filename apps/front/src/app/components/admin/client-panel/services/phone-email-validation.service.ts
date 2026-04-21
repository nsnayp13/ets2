import { Injectable, inject } from '@angular/core';
import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { gql } from '@apollo/client';
import { firstValueFrom } from 'rxjs';

export interface EmailTakenResult {
	message: string;
	clientId: number | null;
	companyName: string | null;
	responsibleShortName: string | null;
	departmentTitle: string | null;
}

export interface PhoneTakenResult {
	message: string;
	contactId: number | null;
	clientId: number | null;
	companyName: string | null;
	responsibleShortName: string | null;
	departmentTitle: string | null;
}

const CHECK_EMAIL_EXISTS = gql`
	query CheckEmailExists($filter: AccountFilterInput!) {
		accounts(filter: $filter) {
			id
			email
			client {
				id
				company {
					name
				}
				responsible {
					shortName
				}
				department {
					title
				}
			}
		}
	}
`;

const CHECK_PHONE_EXISTS = gql`
	query CheckPhoneExists($filter: ContactFilterInput) {
		contacts(filter: $filter) {
			id
			phones {
				phoneNumber
			}
			client {
				id
				company {
					name
				}
				responsible {
					shortName
				}
				department {
					title
				}
			}
		}
	}
`;

/**
 * Сервис проверки занятости email и телефона.
 * Логика совпадает с валидацией в client-create-wizard.
 */
@Injectable({
	providedIn: 'root',
})
export class PhoneEmailValidationService {
	private readonly apollo = inject(Apollo);

	/**
	 * Нормализация номера телефона для сравнения с бэкендом (11 цифр, начинается с 7).
	 */
	normalizePhone(phone: string | null | undefined): string | null {
		if (!phone) return null;
		let clean = String(phone).trim().replace(/\D/g, '');
		if (!clean) return null;
		if (clean.startsWith('8')) clean = '7' + clean.substring(1);
		if (!clean.startsWith('7')) clean = '7' + clean;
		return clean.length === 11 ? clean : null;
	}

	/**
	 * Проверка занятости email.
	 * @param excludeAccountId — при редактировании аккаунта: если найден только этот аккаунт, считаем email свободным.
	 */
	async checkEmailTaken(
		email: string | null | undefined,
		excludeAccountId?: number | null,
	): Promise<EmailTakenResult | null> {
		const trimmed = email?.trim();
		if (!trimmed) return null;

		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(trimmed)) return null;

		try {
			const result = await firstValueFrom(
				this.apollo.query<{
					accounts?: Array<{
						id: number;
						email?: string | null;
						client?: {
							id: number;
							company?: { name?: string | null } | null;
							responsible?: { shortName?: string | null } | null;
							department?: { title?: string | null } | null;
						} | null;
					}>;
				}>({
					query: CHECK_EMAIL_EXISTS,
					variables: { filter: { emailExact: trimmed } },
					fetchPolicy: 'network-only',
				}),
			);

			const accounts = result.data?.accounts ?? [];
			if (accounts.length === 0) return null;
			if (excludeAccountId != null && accounts.length === 1 && accounts[0].id === excludeAccountId) {
				return null;
			}

			const account = accounts[0];
			const client = account.client;
			return {
				message: 'Email уже используется',
				clientId: client?.id ?? null,
				companyName: client?.company?.name ?? null,
				responsibleShortName: client?.responsible?.shortName ?? null,
				departmentTitle: client?.department?.title ?? null,
			};
		} catch {
			return null;
		}
	}

	/**
	 * Проверка занятости телефона (по контактам).
	 * @param excludeContactId — при редактировании контакта: если найден только этот контакт, считаем телефон свободным.
	 */
	async checkPhoneTaken(
		phone: string | null | undefined,
		excludeContactId?: number | null,
		excludeClientId?: number | null,
	): Promise<PhoneTakenResult | null> {
		const cleanPhone = this.normalizePhone(phone);
		if (!cleanPhone) return null;

		try {
			const result = await firstValueFrom(
				this.apollo.query<{
					contacts?: Array<{
						id: number;
						phones?: Array<{ phoneNumber?: string | null }>;
						client?: {
							id: number;
							company?: { name?: string | null } | null;
							responsible?: { shortName?: string | null } | null;
							department?: { title?: string | null } | null;
						} | null;
					}>;
				}>({
					query: CHECK_PHONE_EXISTS,
					variables: { filter: { phone: cleanPhone } },
					fetchPolicy: 'network-only',
				}),
			);

			const contacts = result.data?.contacts ?? [];
			if (contacts.length === 0) return null;

			const filtered = contacts.filter(contact => {
				// Исключаем собственный контакт при редактировании контакта.
				if (excludeContactId != null && contact.id === excludeContactId) {
					return false;
				}
				// При редактировании аккаунта телефон у контакта этого же клиента допустим.
				if (excludeClientId != null && contact.client?.id === excludeClientId) {
					return false;
				}
				return true;
			});
			if (filtered.length === 0) return null;

			const contact = filtered[0];
			const client = contact.client;
			return {
				message: 'Телефон уже используется',
				contactId: contact.id,
				clientId: client?.id ?? null,
				companyName: client?.company?.name ?? null,
				responsibleShortName: client?.responsible?.shortName ?? null,
				departmentTitle: client?.department?.title ?? null,
			};
		} catch {
			return null;
		}
	}

	/**
	 * AsyncValidator для поля email (для использования в формах).
	 * @param getExcludeAccountId — функция, возвращающая id аккаунта при редактировании (исключить из проверки).
	 */
	emailTakenValidator(getExcludeAccountId?: () => number | null): AsyncValidatorFn {
		return (control: AbstractControl): Promise<ValidationErrors | null> => {
			return this.checkEmailTaken(control.value, getExcludeAccountId?.() ?? null).then(
				result => (result ? { emailExists: result } : null),
			);
		};
	}

	/**
	 * AsyncValidator для поля телефона (для использования в формах).
	 * @param getExcludeContactId — функция, возвращающая id контакта при редактировании (исключить из проверки).
	 * @param getOriginalPhone — при редактировании аккаунта: если значение совпадает с исходным телефоном, не проверять.
	 */
	phoneTakenValidator(
		getExcludeContactId?: () => number | null,
		getOriginalPhone?: () => string | null,
		getExcludeClientId?: () => number | null,
	): AsyncValidatorFn {
		return (control: AbstractControl): Promise<ValidationErrors | null> => {
			const value = String(control.value ?? '').trim();
			if (!value) return Promise.resolve(null);
			const validatedPhone = this.normalizePhone(value);
			if (!validatedPhone) return Promise.resolve(null);

			// При редактировании аккаунта: тот же телефон, что и был — не считать занятым
			const original = getOriginalPhone?.();
			if (original != null && validatedPhone === this.normalizePhone(original)) {
				return Promise.resolve(null);
			}

			return this.checkPhoneTaken(
				value,
				getExcludeContactId?.() ?? null,
				getExcludeClientId?.() ?? null,
			).then(result => {
				// Защита от гонки async-валидации: если поле уже изменилось, не применяем старый результат.
				const currentPhone = this.normalizePhone(String(control.value ?? '').trim());
				if (currentPhone !== validatedPhone) {
					return null;
				}
				return result ? { phoneExists: result } : null;
			});
		};
	}
}
