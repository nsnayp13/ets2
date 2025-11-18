import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ClientInfoEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Info DataLoader - DataLoader для получения ClientInfoEntity для каждого client
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждого клиента, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 *
 * Принципы работы:
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Используется для разрешения связей в GraphQL через ResolveField
 * - Загружает ClientInfoEntity по clientId (FK находится в ClientInfoEntity)
 */
@Injectable()
export class ClientInfoDataLoader {
	private clientInfoLoader: DataLoader<number, ClientInfoEntity | null>;

	constructor(private em: EntityManager) {
		// Загрузка ClientInfoEntity по clientId (FK: company_department_id)
		this.clientInfoLoader = new DataLoader<number, ClientInfoEntity | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Загружаем ClientInfoEntity по FK company_department_id
				const clientInfos = await this.em.find(ClientInfoEntity, {
					client: { id: { $in: [...clientIds] } },
				});

				// Популируем связь client для получения clientId
				if (clientInfos.length > 0) {
					await this.em.populate(clientInfos, ['client']);
				}

				// Создаем Map: clientId -> ClientInfoEntity
				const infoMap = new Map<number, ClientInfoEntity | null>();
				for (const info of clientInfos) {
					const clientId = info.client?.id;
					if (clientId) {
						infoMap.set(clientId, info);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => infoMap.get(clientId) || null);
			},
		);
	}

	/**
	 * Получение DataLoader для ClientInfoEntity
	 *
	 * @returns DataLoader для загрузки ClientInfoEntity для каждого client
	 */
	infoByClient() {
		return this.clientInfoLoader;
	}
}
