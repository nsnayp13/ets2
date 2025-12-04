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
	 * Форматирует номер телефона (удаляет все кроме цифр)
	 */
	formatPhoneNumber(str: string): string | null {
		if (!str) {
			return null;
		}

		// Удаляем все кроме цифр
		const cleaned = str.replace(/\D/g, '');

		// Проверка на минимальную длину (минимум 10 цифр)
		if (cleaned.length < 10) {
			return null;
		}

		return cleaned;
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
