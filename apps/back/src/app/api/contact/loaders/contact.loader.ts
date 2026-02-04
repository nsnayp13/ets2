import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ContactEntity, ClientContactEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Contact DataLoader - DataLoader для батчинга запросов контактов
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждого контакта, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 */
@Injectable({ scope: Scope.REQUEST })
export class ContactDataLoader {
	private contactsByClientLoader: DataLoader<number, ContactEntity[]>;

	constructor(private em: EntityManager) {
		// Загрузка контактов по clientId через ClientContactEntity
		this.contactsByClientLoader = new DataLoader<number, ContactEntity[]>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Загружаем ClientContactEntity по FK company_department_id
				const clientContacts = await this.em.find(ClientContactEntity, {
					client: { id: { $in: [...clientIds] } },
				});

				// Популируем связи для получения contact и телефонов
				if (clientContacts.length > 0) {
					await this.em.populate(clientContacts, ['client', 'contact', 'contact.phones']);
				}

				// Создаем Map: clientId -> ContactEntity[]
				const contactsMap = new Map<number, ContactEntity[]>();
				for (const clientContact of clientContacts) {
					const clientId = clientContact.client?.id;
					const contact = clientContact.contact;
					if (clientId && contact) {
						if (!contactsMap.has(clientId)) {
							contactsMap.set(clientId, []);
						}
						contactsMap.get(clientId).push(contact);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => contactsMap.get(clientId) || []);
			},
		);
	}

	/**
	 * Получение DataLoader для контактов по clientId
	 *
	 * @returns DataLoader для загрузки ContactEntity[] для каждого client
	 */
	contactsByClient() {
		return this.contactsByClientLoader;
	}
}
