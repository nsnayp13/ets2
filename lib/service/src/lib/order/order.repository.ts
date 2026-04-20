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

		// Период по dateCreate (`dc`), как в client-history.repository (dateCreateFrom / dateCreateTo)
		const dateCreateCond: { $gte?: Date; $lte?: Date } = {};
		if (filter.dateFrom != null) {
			dateCreateCond.$gte = filter.dateFrom;
		}
		if (filter.dateTo != null) {
			dateCreateCond.$lte = filter.dateTo;
		}
		if (Object.keys(dateCreateCond).length > 0) {
			q.dateCreate = dateCreateCond as any;
		}

		// Фильтр по Account IDs
		if (filter.accountIds && filter.accountIds.length > 0) {
			q.account = { id: { $in: filter.accountIds } } as any;
		}

		// Фильтры по Client IDs, Company IDs и текстовому поиску по company.name (через account -> clientAccount -> client)
		const clientFilter: Record<string, unknown> = {};
		if (filter.clientIds && filter.clientIds.length > 0) {
			clientFilter.id = { $in: filter.clientIds };
		}
		const companyCond: Record<string, unknown> = {};
		if (filter.companyIds && filter.companyIds.length > 0) {
			companyCond.id = { $in: filter.companyIds };
		}
		if (filter.clientSearch != null && filter.clientSearch.trim() !== '') {
			companyCond.name = { $ilike: `%${filter.clientSearch.trim()}%` };
		}
		if (Object.keys(companyCond).length > 0) {
			clientFilter.company = companyCond;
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

		const findOpts: {
			orderBy: { dateCreate: 'DESC'; id: 'DESC' };
			limit?: number;
		} = {
			// dateCreate nullable — вторичная сортировка по id стабилизирует порядок
			orderBy: { dateCreate: 'DESC', id: 'DESC' },
		};
		if (filter.limit != null) {
			findOpts.limit = filter.limit;
		}

		return this.find(q, findOpts);
	}

	// TODO: Добавьте дополнительные методы репозитория здесь
}
