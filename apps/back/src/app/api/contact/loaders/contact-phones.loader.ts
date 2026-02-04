import { Injectable, Scope } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import DataLoader from 'dataloader';
import { ContactPhoneEntity } from '@ets/service';

/**
 * ContactPhonesDataLoader - DataLoader для загрузки телефонов контактов
 *
 * @description DataLoader для эффективной загрузки телефонов для контактов.
 * Решает проблему N+1 запросов при загрузке телефонов для множества контактов.
 */
@Injectable({ scope: Scope.REQUEST })
export class ContactPhonesDataLoader {
	private phonesLoader: DataLoader<number, ContactPhoneEntity[]>;

	constructor(private readonly em: EntityManager) {
		this.phonesLoader = new DataLoader<number, ContactPhoneEntity[]>(
			async (contactPersonIds: readonly number[]) => {
				// Загружаем все телефоны для всех контактов одним запросом
				const phones = await this.em.find(ContactPhoneEntity, {
					contact: { id: { $in: [...contactPersonIds] } },
				});

				// Группируем телефоны по контактам
				const phonesByContactPerson = new Map<number, ContactPhoneEntity[]>();

				// Инициализируем пустые массивы для всех контактов
				contactPersonIds.forEach(contactPersonId => {
					phonesByContactPerson.set(contactPersonId, []);
				});

				// Заполняем телефоны для каждого контакта
				// Используем FK напрямую из Reference, без загрузки contact
				phones.forEach(phone => {
					// Доступ к .id через Reference не вызывает запрос к БД
					const contactPersonId = phone.contact.id;
					const existingPhones = phonesByContactPerson.get(contactPersonId) || [];
					existingPhones.push(phone);
					phonesByContactPerson.set(contactPersonId, existingPhones);
				});

				// Возвращаем телефоны в том же порядке, что и входные contactPersonIds
				return contactPersonIds.map(
					contactPersonId => phonesByContactPerson.get(contactPersonId) || [],
				);
			},
		);
	}

	/**
	 * Возвращает DataLoader для загрузки телефонов контактов
	 *
	 * @returns DataLoader<number, ContactPhoneEntity[]>
	 */
	phonesByContactPerson(): DataLoader<number, ContactPhoneEntity[]> {
		return this.phonesLoader;
	}
}
