import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ClientStatDayRepository, ClientStatFilterInterface } from '@ets/service';

type StatAggKey = { clientId: number; filter: ClientStatFilterInterface };

@Injectable({ scope: Scope.REQUEST })
export class ClientStatDataLoader {
	private statAggLoader: DataLoader<StatAggKey, any, string>;

	constructor(private readonly clientStatDayRepository: ClientStatDayRepository) {
		this.statAggLoader = new DataLoader<StatAggKey, any, string>(
			async keys => {
				if (!keys.length) return [];

				const clientIds = Array.from(new Set(keys.map(k => k.clientId)));
				// Берём фильтр из первого ключа и подмешиваем clientIds батча
				const baseFilter = keys[0].filter || {};
				const filter: ClientStatFilterInterface = { ...baseFilter, clientIds };
				const rows = await this.clientStatDayRepository.aggregateAll(filter);
				return keys.map(key => rows.get(key.clientId) || null);
			},
			{
				cacheKeyFn: (key: StatAggKey) =>
					`${key.clientId}:${key.filter?.period?.[0]?.toISOString?.() ?? ''}:${
						key.filter?.period?.[1]?.toISOString?.() ?? ''
					}`,
			},
		);
	}

	aggregate() {
		return this.statAggLoader;
	}
}
