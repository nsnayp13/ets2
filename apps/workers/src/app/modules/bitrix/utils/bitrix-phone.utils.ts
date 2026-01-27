import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, ContactPhoneEntity } from '@ets/service';

/**
 * Утилиты для работы с телефонными номерами в контексте Bitrix интеграции
 */
@Injectable()
export class BitrixPhoneUtils {
	constructor(private readonly em: EntityManager) {}

	/**
	 * Форматирует номер телефона из Bitrix:
	 * - Удаляет все символы кроме цифр (пробелы, дефисы, скобки и т.д.)
	 * - Заменяет первую цифру 8 на 7
	 * - Приводит к формату 7XXXXXXXXXX (11 цифр: 7 + 10 цифр)
	 */
	formatPhoneNumber(str: string): string | null {
		if (!str) {
			return null;
		}

		// Удаляем все кроме цифр (пробелы, дефисы, скобки и т.д.)
		const cleaned = str.replace(/\D/g, '');

		// Проверка на минимальную длину (минимум 10 цифр)
		if (cleaned.length < 10) {
			return null;
		}

		let result = cleaned;

		// Если номер начинается с 8, заменяем на 7
		if (result.startsWith('8')) {
			result = '7' + result.substring(1);
		}

		// Если номер не начинается с 7 или 8, но имеет 10 цифр, добавляем 7 в начало
		if (!result.startsWith('7') && result.length === 10) {
			result = '7' + result;
		}

		// Если номер начинается с 7, но имеет больше 11 цифр, берем первые 11
		if (result.startsWith('7') && result.length > 11) {
			result = result.substring(0, 11);
		}

		// Проверка: итоговый номер должен быть 7XXXXXXXXXX (11 цифр: 7 + 10 цифр)
		if (result.length !== 11 || !result.startsWith('7')) {
			return null;
		}

		return result;
	}

	/**
	 * Проверяет наличие номера телефона в БД (AccountEntity.phone и ContactPhoneEntity.phoneNumber)
	 */
	async isPhoneInDatabase(phone: string): Promise<boolean> {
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
}
