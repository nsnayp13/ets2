import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { CallRepository } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Call First Date DataLoader - DataLoader для получения самого раннего call для каждого client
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
 * - Находит самый ранний call по dateCreate для каждого client
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientCallFirstDateDataLoader {
	private callFirstDateLoader: DataLoader<number, Date | null>;

	constructor(
		private em: EntityManager,
		private callRepository: CallRepository,
	) {
		// Загрузка самого раннего call по dateCreate для каждого client
		this.callFirstDateLoader = new DataLoader<number, Date | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Используем Repository для получения звонков с фильтром по clientIds
				const calls = await this.callRepository.filter({
					clientIds: [...clientIds],
				});

				// Популируем связи для получения clientId
				if (calls.length > 0) {
					await this.em.populate(calls, ['client']);
				}

				// Группируем звонки по clientId и находим самый ранний dateCreate
				const dateMap = new Map<number, Date | null>();
				for (const call of calls) {
					const clientId = call.client?.id;
					if (clientId && call.dateCreate) {
						const existingDate = dateMap.get(clientId);
						if (!existingDate || call.dateCreate < existingDate) {
							dateMap.set(clientId, call.dateCreate);
						}
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => dateMap.get(clientId) || null);
			},
		);
	}

	/**
	 * Получение DataLoader для самого раннего call по dateCreate
	 *
	 * @returns DataLoader для загрузки самого раннего call по dateCreate для каждого client
	 */
	callFirstDateCreate() {
		return this.callFirstDateLoader;
	}
}
