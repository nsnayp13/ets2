import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { RealizationService } from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Sales Dynamics DataLoader - DataLoader для получения динамики продаж (6 и 3 месяца) для каждого client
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
 * - Вычисляет динамику продаж: процент отношения средних значений продаж за 3 месяца и за 6 месяцев (исключая текущий месяц)
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientSalesDynamicsDataLoader {
	private salesDynamicsLoader: DataLoader<number, number | null>;

	constructor(
		private em: EntityManager,
		private realizationService: RealizationService,
	) {
		// Загрузка динамики продаж для каждого client
		this.salesDynamicsLoader = new DataLoader<number, number | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				const now = new Date();

				// Период 1: полгода (6 месяцев) кроме текущего месяца
				// С 7 месяцев назад до 1 месяца назад (исключая текущий месяц)
				const period1Start = new Date(now.getFullYear(), now.getMonth() - 7, 1);
				const period1End = new Date(
					now.getFullYear(),
					now.getMonth() - 1,
					0,
					23,
					59,
					59,
					999,
				);

				// Период 2: 3 месяца кроме текущего месяца
				// С 4 месяцев назад до 1 месяца назад (исключая текущий месяц)
				const period2Start = new Date(now.getFullYear(), now.getMonth() - 4, 1);
				const period2End = new Date(
					now.getFullYear(),
					now.getMonth() - 1,
					0,
					23,
					59,
					59,
					999,
				);

				// Получаем summary для обоих периодов с группировкой по клиенту и месяцу
				const summary1 = await this.realizationService.summary({
					clientIds: [...clientIds],
					period: [period1Start, period1End],
					groupBy: [GroupBy.CLIENT, GroupBy.MONTH],
				});

				const summary2 = await this.realizationService.summary({
					clientIds: [...clientIds],
					period: [period2Start, period2End],
					groupBy: [GroupBy.CLIENT, GroupBy.MONTH],
				});

				// Создаем Map: clientId -> массив сумм по месяцам
				const sum1ByClientMap = new Map<number, number[]>();
				const sum2ByClientMap = new Map<number, number[]>();

				for (const item of summary1) {
					if (item.clientId) {
						if (!sum1ByClientMap.has(item.clientId)) {
							sum1ByClientMap.set(item.clientId, []);
						}
						sum1ByClientMap.get(item.clientId)?.push(item.sum || 0);
					}
				}

				for (const item of summary2) {
					if (item.clientId) {
						if (!sum2ByClientMap.has(item.clientId)) {
							sum2ByClientMap.set(item.clientId, []);
						}
						sum2ByClientMap.get(item.clientId)?.push(item.sum || 0);
					}
				}

				// Вычисляем динамику для каждого клиента
				return clientIds.map(clientId => {
					const sums1 = sum1ByClientMap.get(clientId) || [];
					const sums2 = sum2ByClientMap.get(clientId) || [];

					// Вычисляем средние значения
					// Среднее за период 1 (6 месяцев) = сумма всех продаж / количество месяцев
					const avg1 =
						sums1.length > 0
							? sums1.reduce((acc, sum) => acc + sum, 0) / sums1.length
							: 0;

					// Среднее за период 2 (3 месяца) = сумма всех продаж / количество месяцев
					const avg2 =
						sums2.length > 0
							? sums2.reduce((acc, sum) => acc + sum, 0) / sums2.length
							: 0;

					// Если нет продаж в периоде 1, возвращаем null
					if (avg1 === 0) {
						return null;
					}

					// Вычисляем процент отношения: ((avg2 - avg1) / avg1) * 100
					const dynamics = ((avg2 - avg1) / avg1) * 100;
					return Math.round(dynamics * 100) / 100; // Округляем до 2 знаков после запятой
				});
			},
		);
	}

	/**
	 * Получение DataLoader для динамики продаж
	 *
	 * @returns DataLoader для загрузки динамики продаж (в процентах) для каждого client
	 */
	salesDynamics() {
		return this.salesDynamicsLoader;
	}
}
