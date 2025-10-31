import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { OrderEntity } from './order.entity';
import { OrderFilterType } from './order.types';

/**
 * Order Repository
 *
 * @description Слой доступа к данным для Order.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class OrderRepository extends EntityRepository<OrderEntity> {
	private readonly logger = new Logger(OrderRepository.name);

	/**
	 * Фильтрация Order по заданным критериям
	 *
	 * @param filter - Фильтр типа OrderFilterType
	 * @returns Promise<OrderEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: OrderFilterType = {}): Promise<OrderEntity[]> {
		const q: FilterQuery<OrderEntity> = {};

		// Фильтр по ID
		if (filter.ids && filter.ids.length > 0) {
			q.id = { $in: filter.ids };
		}

		// Фильтр по Account IDs
		if (filter.accountIds && filter.accountIds.length > 0) {
			q.account = { id: { $in: filter.accountIds } } as any;
		}

		// Фильтры по Client IDs и Company IDs (через account -> clientAccount -> client)
		// Объединяем условия, чтобы они работали вместе при одновременном использовании
		const clientFilter: any = {};
		if (filter.clientIds && filter.clientIds.length > 0) {
			clientFilter.id = { $in: filter.clientIds };
		}
		if (filter.companyIds && filter.companyIds.length > 0) {
			clientFilter.company = { id: { $in: filter.companyIds } };
		}

		// Применяем фильтр по client, если задан хотя бы один из критериев
		if (Object.keys(clientFilter).length > 0) {
			q.account = {
				...(q.account as object),
				clientAccount: {
					client: clientFilter,
				},
			} as any;
		}

		return this.find(q);
	}

	// TODO: Добавьте дополнительные методы репозитория здесь
}
