import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ClientEntity, RealizationService } from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Months Without Purchase DataLoader - DataLoader для получения количества месяцев без покупок для каждого client
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждого клиента, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 *
 * Принципы работы:
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Использует realizationService.summary() с группировкой по месяцам за последние 7 месяцев
 * - Подсчитывает количество месяцев без продаж только после createdAt клиента
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientMonthsWithoutPurchaseDataLoader {
	private monthsWithoutPurchaseLoader: DataLoader<number, number | null>;

	constructor(
		private em: EntityManager,
		private realizationService: RealizationService,
	) {
		// Загрузка количества месяцев без покупок для каждого client
		this.monthsWithoutPurchaseLoader = new DataLoader<number, number | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Загружаем клиентов для получения их createdAt
				const clients = await this.em.find(ClientEntity, {
					id: { $in: [...clientIds] },
				});

				// Создаем Map: clientId -> createdAt
				const clientCreatedAtMap = new Map<number, Date>();
				for (const client of clients) {
					if (client.createdAt) {
						clientCreatedAtMap.set(client.id, client.createdAt);
					}
				}

				// Вычисляем период: последние 7 месяцев (включая текущий)
				// Начало: 1-е число 6 месяцев назад (включая текущий = 7 месяцев)
				const now = new Date();
				const periodStart = new Date(now.getFullYear(), now.getMonth() - 6, 1);
				const periodEnd = now;

				// Получаем summary с группировкой по клиенту и месяцу
				const summaries = await this.realizationService.summary({
					clientIds: [...clientIds],
					period: [periodStart, periodEnd],
					groupBy: [GroupBy.CLIENT, GroupBy.MONTH],
				});

				// Создаем Map: clientId -> Set месяцев с продажами (в формате "YYYY-MM")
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

				// Генерируем список всех месяцев за последние 7 месяцев
				const allMonths: string[] = [];
				for (let i = 6; i >= 0; i--) {
					const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
					const monthKey = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
					allMonths.push(monthKey);
				}

				// Для каждого клиента считаем количество месяцев без продаж
				return clientIds.map(clientId => {
					const createdAt = clientCreatedAtMap.get(clientId);
					if (!createdAt) {
						return null;
					}

					// Нормализуем createdAt: берем первый день месяца
					const createdAtMonth = new Date(
						createdAt.getFullYear(),
						createdAt.getMonth(),
						1,
					);
					const createdAtMonthKey = `${createdAtMonth.getFullYear()}-${String(createdAtMonth.getMonth() + 1).padStart(2, '0')}`;

					// Фильтруем месяцы: только те, которые идут после createdAt
					const monthsAfterCreatedAt = allMonths.filter(monthKey => {
						return monthKey >= createdAtMonthKey;
					});

					// Получаем месяцы с продажами для этого клиента
					const monthsWithSales = clientMonthsWithSalesMap.get(clientId) || new Set();

					// Считаем количество месяцев без продаж
					const monthsWithoutSales = monthsAfterCreatedAt.filter(
						monthKey => !monthsWithSales.has(monthKey),
					).length;

					// Возвращаем число от 0 до 7
					return Math.min(7, Math.max(0, monthsWithoutSales));
				});
			},
		);
	}

	/**
	 * Получение DataLoader для количества месяцев без покупок
	 *
	 * @returns DataLoader для загрузки количества месяцев без покупок для каждого client
	 */
	monthsWithoutPurchase() {
		return this.monthsWithoutPurchaseLoader;
	}
}
