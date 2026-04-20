import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { RealizationService } from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Purchase Frequency DataLoader - DataLoader для получения периодичности покупок по месяцам для каждого client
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
 * - Подсчитывает количество месяцев с продажами за последний год (12 месяцев)
 * - При отсутствии отгрузок в окне возвращается **0** (не null), в одном стиле с «месяцев без покупок»
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientPurchaseFrequencyDataLoader {
	private purchaseFrequencyLoader: DataLoader<number, number>;

	constructor(
		private em: EntityManager,
		private realizationService: RealizationService,
	) {
		// Загрузка периодичности покупок для каждого client
		this.purchaseFrequencyLoader = new DataLoader<number, number>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Вычисляем период: 12 месяцев включая текущий (как в виджете графика продаж)
				const now = new Date();
				const periodStart = new Date(
					now.getFullYear(),
					now.getMonth() - (12 - 1), // -11: 12 месяцев включая текущий
					1,
				);
				const periodEnd = new Date(
					now.getFullYear(),
					now.getMonth() + 1,
					0,
					23,
					59,
					59,
					999,
				);

				// Получаем summary с группировкой по клиенту и месяцу
				const summaries = await this.realizationService.summary({
					clientIds: [...clientIds],
					period: [periodStart, periodEnd],
					groupBy: [GroupBy.CLIENT, GroupBy.MONTH],
				});

				// Создаем Map: clientId -> Set месяцев с продажами
				const clientMonthsWithSalesMap = new Map<number, Set<string>>();

				for (const summary of summaries) {
					if (summary.clientId && summary.month) {
						const clientId = summary.clientId;
						if (!clientMonthsWithSalesMap.has(clientId)) {
							clientMonthsWithSalesMap.set(clientId, new Set());
						}
						// Нормализуем месяц: берем первые 7 символов "YYYY-MM" из строки "YYYY-MM-DD"
						const monthKey = summary.month.substring(0, 7);
						clientMonthsWithSalesMap.get(clientId)?.add(monthKey);
					}
				}

				// Для каждого клиента считаем количество месяцев с продажами
				return clientIds.map(clientId => {
					const monthsWithSales = clientMonthsWithSalesMap.get(clientId);
					if (!monthsWithSales) {
						// Нет строк summary за год — 0 мес. с отгрузками (как пустой набор в months-without loader)
						return 0;
					}
					// Возвращаем количество месяцев с продажами (от 0 до 12)
					return Math.min(12, monthsWithSales.size);
				});
			},
		);
	}

	/**
	 * Получение DataLoader для периодичности покупок
	 *
	 * @returns DataLoader для загрузки периодичности покупок (количество месяцев с продажами за год) для каждого client
	 */
	purchaseFrequency() {
		return this.purchaseFrequencyLoader;
	}
}
