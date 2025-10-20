import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ClientStatDayRepository, ClientStatFilterInterface } from '@ets/service';

type StatSaleSumKey = { clientId: number; filter: ClientStatFilterInterface };

@Injectable()
export class ClientStatDataLoader {
	private statSaleSumLoader: DataLoader<StatSaleSumKey, string, string>;

	constructor(private readonly clientStatDayRepository: ClientStatDayRepository) {
		this.statSaleSumLoader = new DataLoader<StatSaleSumKey, string, string>(
			async keys => {
				if (!keys.length) return [];

				const clientIds = Array.from(new Set(keys.map(k => k.clientId)));
				// Берём фильтр из первого ключа и подмешиваем clientIds батча
				const baseFilter = keys[0].filter || {};
				const filter: ClientStatFilterInterface = { ...baseFilter, clientIds };
				const sums = await this.clientStatDayRepository.sumSale(filter);
				return keys.map(key => sums.get(key.clientId) || '0');
			},
			{
				cacheKeyFn: (key: StatSaleSumKey) =>
					`${key.clientId}:${key.filter?.period?.[0]?.toISOString?.() ?? ''}:${
						key.filter?.period?.[1]?.toISOString?.() ?? ''
					}`,
			},
		);
	}

	statSaleSum() {
		return this.statSaleSumLoader;
	}
}
