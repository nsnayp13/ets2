import { EntityRepository } from '@mikro-orm/postgresql';
import { ClientHistoryEntity } from './client-history.entity';
import { ClientHistoryFilterInterface } from './client-history.types';

export class ClientHistoryRepository extends EntityRepository<ClientHistoryEntity> {
	/**
	 * Фильтрация записей истории клиентов
	 *
	 * @param filter - Фильтр для поиска записей истории
	 * @returns Promise<ClientHistoryEntity[]> - Массив найденных записей истории БЕЗ populate связей
	 */
	async filter(filter: ClientHistoryFilterInterface): Promise<ClientHistoryEntity[]> {
		const qb = this.createQueryBuilder('ch');

		if (filter.ids?.length) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.clientIds?.length) {
			qb.andWhere({ client: { $in: filter.clientIds } });
		}

		if (filter.userIds?.length) {
			qb.andWhere({ user: { $in: filter.userIds } });
		}

		if (filter.responsibleIds?.length) {
			qb.andWhere({ responsible: { $in: filter.responsibleIds } });
		}

		if (filter.dateCreateFrom) {
			qb.andWhere({ dateCreate: { $gte: filter.dateCreateFrom } });
		}

		if (filter.dateCreateTo) {
			qb.andWhere({ dateCreate: { $lte: filter.dateCreateTo } });
		}

		if (filter.comment) {
			qb.andWhere({ comment: { $ilike: `%${filter.comment}%` } });
		}

		qb.orderBy({ dateCreate: 'DESC' });

		return qb.getResult();
	}
}
