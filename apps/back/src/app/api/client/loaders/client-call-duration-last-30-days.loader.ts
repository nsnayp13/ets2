import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { CallRepository } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Call Duration Last 30 Days DataLoader - DataLoader для получения суммы длительности звонков за последние 30 дней для каждого client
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
 * - Суммирует duration всех звонков за последние 30 дней для каждого client (в минутах)
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientCallDurationLast30DaysDataLoader {
	private callDurationLoader: DataLoader<number, number | null>;

	constructor(
		private em: EntityManager,
		private callRepository: CallRepository,
	) {
		// Загрузка суммы duration звонков за последние 30 дней для каждого client
		this.callDurationLoader = new DataLoader<number, number | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Вычисляем период: последние 30 дней
				const now = new Date();
				const periodStart = new Date(now);
				periodStart.setDate(periodStart.getDate() - 30);
				periodStart.setHours(0, 0, 0, 0);
				const periodEnd = new Date(now);
				periodEnd.setHours(23, 59, 59, 999);

				// Используем Repository для получения звонков с фильтром по clientIds и периоду
				const calls = await this.callRepository.filter({
					clientIds: [...clientIds],
					period: [periodStart, periodEnd],
				});

				// Популируем связи для получения clientId
				if (calls.length > 0) {
					await this.em.populate(calls, ['client']);
				}

				// Группируем звонки по clientId и суммируем duration (в секундах)
				const durationMap = new Map<number, number>();
				for (const call of calls) {
					const clientId = call.client?.id;
					if (clientId && call.duration) {
						const currentDuration = durationMap.get(clientId) || 0;
						durationMap.set(clientId, currentDuration + call.duration);
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				// Преобразуем секунды в минуты и округляем
				return clientIds.map(clientId => {
					const seconds = durationMap.get(clientId);
					return seconds ? Math.round(seconds / 60) : null;
				});
			},
		);
	}

	/**
	 * Получение DataLoader для суммы duration звонков за последние 30 дней
	 *
	 * @returns DataLoader для загрузки суммы duration звонков (в минутах) для каждого client
	 */
	callDurationLast30Days() {
		return this.callDurationLoader;
	}
}
