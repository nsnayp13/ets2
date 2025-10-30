import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { ItemEntity } from './item.entity';
import { ItemFilterType } from './item.types';

/**
 * Item Repository
 *
 * @description Слой доступа к данным для Item.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class ItemRepository extends EntityRepository<ItemEntity> {
	/**
	 * Фильтрация Item по заданным критериям
	 *
	 * @param filter - Фильтр типа ItemFilterType
	 * @returns Promise<ItemEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: ItemFilterType = {}): Promise<ItemEntity[]> {
		const q: FilterQuery<ItemEntity> = {};

		// Фильтр по ID
		if (filter.ids && filter.ids.length > 0) {
			q.id = { $in: filter.ids };
		}

		// Фильтр по Client IDs (через JOIN с Account -> ClientAccount -> Client)
		if (filter.clientIds && filter.clientIds.length > 0) {
			q.account = { clientAccount: { client: { $in: filter.clientIds } } };
		}

		// Фильтр по наличию в заказе
		if (filter.isInOrder !== undefined) {
			if (filter.isInOrder === false) {
				q.order = null;
			} else {
				q.order = { $ne: null };
			}
		}

		// Фильтр по списку заказов
		if (filter.orderIds && filter.orderIds.length > 0) {
			q.order = { ...(q.order as object), id: { $in: filter.orderIds } } as any;
		}

		return this.find(q);
	}
}
