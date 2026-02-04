import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { CallRepository } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Call Success Last Date DataLoader - DataLoader для получения последнего успешного call (duration > 10 секунд, statusCode = 200) для каждого client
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
 * - Находит последний успешный call по dateCreate с duration > 10 секунд и statusCode = 200 для каждого client
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientCallSuccessLastDateDataLoader {
	private callSuccessLastDateLoader: DataLoader<number, Date | null>;

	constructor(
		private em: EntityManager,
		private callRepository: CallRepository,
	) {
		// Загрузка последнего успешного call по dateCreate с duration > 10 секунд и statusCode = 200 для каждого client
		this.callSuccessLastDateLoader = new DataLoader<number, Date | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Используем Repository для получения звонков с фильтром по clientIds и durationMin = 11 (более 10 секунд)
				const calls = await this.callRepository.filter({
					clientIds: [...clientIds],
					durationMin: 11,
				});

				// Популируем связи для получения clientId
				if (calls.length > 0) {
					await this.em.populate(calls, ['client']);
				}

				// Фильтруем только успешные звонки (statusCode = 200) и группируем по clientId
				const dateMap = new Map<number, Date | null>();
				for (const call of calls) {
					const clientId = call.client?.id;
					// Проверяем, что звонок успешный (statusCode = 200)
					if (clientId && call.dateCreate && call.statusCode === 200) {
						const existingDate = dateMap.get(clientId);
						if (!existingDate || call.dateCreate > existingDate) {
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
	 * Получение DataLoader для последнего успешного call по dateCreate с duration > 10 секунд и statusCode = 200
	 *
	 * @returns DataLoader для загрузки последнего успешного call по dateCreate для каждого client
	 */
	callSuccessLastDate() {
		return this.callSuccessLastDateLoader;
	}
}
