import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { RealizationService, RealizationSummaryFilterType } from '@ets/service';
import { RealizationSummaryFilterInputClientCtx } from '../model/realization-summary-filter.input';
import { SaleSummary } from '../model/realization-filter.output';
import { GroupBy } from '@ets/types/ts';

// Тип для составного ключа DataLoader
type SummaryByClientKey = {
	clientId: number;
	filter?: RealizationSummaryFilterInputClientCtx | null;
};

/**
 * Realization Summary By Client DataLoader - DataLoader для батчинга запросов summary по клиентам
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
 * - Поддерживает составные ключи с фильтрами
 * - Всегда использует groupBy: [CLIENT] для группировки по клиентам
 */
@Injectable({ scope: Scope.REQUEST })
export class RealizationSummaryByClientDataLoader {
	private summaryByClientLoader: DataLoader<SummaryByClientKey, SaleSummary[]>;

	constructor(private readonly realizationService: RealizationService) {
		this.summaryByClientLoader = new DataLoader<SummaryByClientKey, SaleSummary[]>(
			async (keys: readonly SummaryByClientKey[]) => {
				if (!keys.length) return [];

				const keysByFilter = new Map<string, SummaryByClientKey[]>();
				for (const key of keys) {
					const filterKey = JSON.stringify(key.filter || {});
					if (!keysByFilter.has(filterKey)) {
						keysByFilter.set(filterKey, []);
					}
					keysByFilter.get(filterKey).push(key);
				}

				const resultMap = new Map<string, Map<number, SaleSummary[]>>();

				for (const [filterKey, groupKeys] of keysByFilter) {
					const clientIds = Array.from(new Set(groupKeys.map(k => k.clientId)));
					const filter = groupKeys[0]?.filter || {};

					const groupBy = filter.groupBy || [];
					const hasClientGroupBy = groupBy.includes(GroupBy.CLIENT);
					const finalGroupBy = hasClientGroupBy ? groupBy : [...groupBy, GroupBy.CLIENT];

					const serviceFilter: RealizationSummaryFilterType = {
						...filter,
						clientIds: [...clientIds],
						groupBy: finalGroupBy,
					};

					const summaries = await this.realizationService.summary(serviceFilter);

					const summaryMap = new Map<number, SaleSummary[]>();
					for (const summary of summaries) {
						const clientId = summary.clientId != null ? Number(summary.clientId) : null;
						if (clientId != null && !isNaN(clientId) && clientIds.includes(clientId)) {
							if (!summaryMap.has(clientId)) {
								summaryMap.set(clientId, []);
							}
							const clientSummaries = summaryMap.get(clientId);
							if (clientSummaries) {
								clientSummaries.push(summary);
							}
						}
					}

					for (const clientId of clientIds) {
						if (!summaryMap.has(clientId)) {
							summaryMap.set(clientId, []);
						}
					}

					resultMap.set(filterKey, summaryMap);
				}

				return keys.map(key => {
					const filterKey = JSON.stringify(key.filter || {});
					const summaryMap = resultMap.get(filterKey);
					return summaryMap?.get(key.clientId) || [];
				});
			},
		);
	}

	/**
	 * Получение DataLoader для summary по клиентам
	 *
	 * @returns DataLoader для загрузки summary для каждого клиента
	 */
	summaryByClient() {
		return this.summaryByClientLoader;
	}
}
