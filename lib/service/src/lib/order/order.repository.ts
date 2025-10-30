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

		// Фильтр по Company IDs (через account -> clientAccount -> client -> company)
		if (filter.companyIds && filter.companyIds.length > 0) {
			q.account = {
				...(q.account as object),
				clientAccount: {
					client: {
						company: { id: { $in: filter.companyIds } },
					},
				},
			} as any;
		}

		// Фильтр по Client IDs (через account -> clientAccount -> client)
		if (filter.clientIds && filter.clientIds.length > 0) {
			q.account = {
				...(q.account as object),
				clientAccount: {
					client: { id: { $in: filter.clientIds } },
				},
			} as any;
		}

		return this.find(q);
	}

	// TODO: Добавьте дополнительные методы репозитория здесь
}
