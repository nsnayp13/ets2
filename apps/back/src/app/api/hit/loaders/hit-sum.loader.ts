import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { HitRepository, HitFilterType } from '@ets/service';
import { HitFilterInputClientCtx } from '../model/hit-filter.input';

type HitSumKey = {
	clientId: number;
	filter?: HitFilterInputClientCtx | null;
};

/**
 * Hit Sum DataLoader - DataLoader для подсчета суммы цен bestoffers hits по фильтру
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Подсчитывает сумму цен bestoffers (priceBestOffer) для клиента с учетом фильтра.
 * Используется в ResolveField методах резолверов для эффективного подсчета.
 */
@Injectable({ scope: Scope.REQUEST })
export class HitSumDataLoader {
	private hitSumLoader: DataLoader<HitSumKey, number>;

	constructor(
		private readonly em: EntityManager,
		private readonly hitRepository: HitRepository,
	) {
		this.hitSumLoader = new DataLoader<HitSumKey, number>(
			async (keys: readonly HitSumKey[]) => {
				if (!keys.length) return [];

				// Группируем ключи по фильтру (строка JSON для сравнения)
				const keysByFilter = new Map<string, HitSumKey[]>();
				for (const key of keys) {
					const filterKey = JSON.stringify(key.filter || {});
					if (!keysByFilter.has(filterKey)) {
						keysByFilter.set(filterKey, []);
					}
					keysByFilter.get(filterKey).push(key);
				}

				const resultMap = new Map<string, Map<number, number>>();

				// Обрабатываем каждую группу ключей с одинаковым фильтром
				for (const [filterKey, groupKeys] of keysByFilter) {
					const clientIds = Array.from(new Set(groupKeys.map(k => k.clientId)));
					const filter = groupKeys[0]?.filter;

					// Создаем фильтр для сервиса, добавляя clientIds
					const serviceFilter: HitFilterType = {
						...filter,
						clientIds: [...clientIds],
					};

					// Используем Repository для получения hits
					const hits = await this.hitRepository.filter(serviceFilter);

					// Популируем связи для получения clientId
					if (hits && hits.length > 0) {
						await this.em.populate(hits, [
							'account',
							'account.clientAccount',
							'account.clientAccount.client',
						]);
					}

					// Подсчитываем сумму цен bestoffers (priceBestOffer) для каждого clientId
					const sumMap = new Map<number, number>();
					for (const hit of hits) {
						const clientId = hit.account?.clientAccount?.client?.id;
						if (clientId && clientIds.includes(clientId)) {
							// Вычисляем сумму bestoffer: только priceBestOffer
							const price = hit.priceBestOffer ? parseFloat(hit.priceBestOffer) : 0;

							const currentSum = sumMap.get(clientId) || 0;
							sumMap.set(clientId, currentSum + price);
						}
					}

					// Инициализируем 0 для всех clientIds, которые не нашли hits
					for (const clientId of clientIds) {
						if (!sumMap.has(clientId)) {
							sumMap.set(clientId, 0);
						}
					}

					resultMap.set(filterKey, sumMap);
				}

				// Возвращаем результаты в том же порядке, что и ключи
				return keys.map(key => {
					const filterKey = JSON.stringify(key.filter || {});
					const sumMap = resultMap.get(filterKey);
					return sumMap?.get(key.clientId) || 0;
				});
			},
		);
	}

	/**
	 * Возвращает DataLoader для подсчета суммы bestoffers hits
	 */
	sumByClient() {
		return this.hitSumLoader;
	}
}
