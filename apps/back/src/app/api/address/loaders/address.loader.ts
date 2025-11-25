import { Injectable } from '@nestjs/common';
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
@Injectable()
export class AddressDataLoader {
	private addressByClientLoader: DataLoader<number, AddressEntity | null>;

	constructor(private em: EntityManager) {
		// Загрузка адреса по clientId через ClientAddressEntity
		this.addressByClientLoader = new DataLoader<number, AddressEntity | null>(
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

				// Создаем Map: clientId -> AddressEntity
				const addressMap = new Map<number, AddressEntity | null>();
				for (const clientAddress of clientAddresses) {
					const clientId = clientAddress.client?.id;
					const address = clientAddress.address;
					if (clientId && address) {
						addressMap.set(clientId, address);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => addressMap.get(clientId) || null);
			},
		);
	}

	/**
	 * Получение DataLoader для адреса по clientId
	 *
	 * @returns DataLoader для загрузки AddressEntity для каждого client
	 */
	addressByClient() {
		return this.addressByClientLoader;
	}
}
