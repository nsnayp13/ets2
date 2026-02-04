import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { AddressEntity, ClientAddressEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Address DataLoader - DataLoader для батчинга запросов адресов
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждого адреса, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 */
@Injectable({ scope: Scope.REQUEST })
export class AddressDataLoader {
	private addressesByClientLoader: DataLoader<number, AddressEntity[]>;

	constructor(private em: EntityManager) {
		// Загрузка адресов по clientId через ClientAddressEntity
		this.addressesByClientLoader = new DataLoader<number, AddressEntity[]>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Загружаем ClientAddressEntity по FK company_department_id
				const clientAddresses = await this.em.find(ClientAddressEntity, {
					client: { id: { $in: [...clientIds] } },
				});

				// Популируем связи для получения address
				if (clientAddresses.length > 0) {
					await this.em.populate(clientAddresses, ['client', 'address']);
				}

				// Создаем Map: clientId -> AddressEntity[]
				const addressesMap = new Map<number, AddressEntity[]>();
				for (const clientAddress of clientAddresses) {
					const clientId = clientAddress.client?.id;
					const address = clientAddress.address;
					if (clientId && address) {
						if (!addressesMap.has(clientId)) {
							addressesMap.set(clientId, []);
						}
						addressesMap.get(clientId).push(address);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => addressesMap.get(clientId) || []);
			},
		);
	}

	/**
	 * Получение DataLoader для адресов по clientId
	 *
	 * @returns DataLoader для загрузки AddressEntity[] для каждого client
	 */
	addressesByClient() {
		return this.addressesByClientLoader;
	}
}
