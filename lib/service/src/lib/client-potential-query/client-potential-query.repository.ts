import { EntityRepository } from '@mikro-orm/postgresql';
import { ClientPotentialQueryEntity } from './client-potential-query.entity';
import { ClientPotentialQueryFilterType } from './client-potential-query.types';

/**
 * ClientPotentialQuery Repository
 *
 * @description Слой доступа к данным для ClientPotentialQuery.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class ClientPotentialQueryRepository extends EntityRepository<ClientPotentialQueryEntity> {
	/**
	 * Фильтрация ClientPotentialQuery по заданным критериям
	 *
	 * @param filter - Фильтр типа ClientPotentialQueryFilterType
	 * @returns Promise<ClientPotentialQueryEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: ClientPotentialQueryFilterType): Promise<ClientPotentialQueryEntity[]> {
		const qb = this.createQueryBuilder('query');

		if (filter.ids && filter.ids.length > 0) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.companyDepartmentIds && filter.companyDepartmentIds.length > 0) {
			qb.andWhere({ companyDepartment: { id: { $in: filter.companyDepartmentIds } } });
		}

		if (filter.userIds && filter.userIds.length > 0) {
			qb.andWhere({ user: { id: { $in: filter.userIds } } });
		}

		if (filter.accepted !== undefined) {
			qb.andWhere({ accepted: filter.accepted });
		}

		if (filter.acceptedUserIds && filter.acceptedUserIds.length > 0) {
			qb.andWhere({ acceptedUser: { id: { $in: filter.acceptedUserIds } } });
		}

		if (filter.dateCreate) {
			qb.andWhere({ dateCreate: filter.dateCreate });
		}

		if (filter.acceptedDate) {
			qb.andWhere({ acceptedDate: filter.acceptedDate });
		}

		if (filter.period && filter.period.length === 2) {
			const [from, to] = filter.period;
			if (from && to) {
				qb.andWhere({ dateCreate: { $gte: from, $lte: to } });
			} else if (from) {
				qb.andWhere({ dateCreate: { $gte: from } });
			} else if (to) {
				qb.andWhere({ dateCreate: { $lte: to } });
			}
		}

		if (filter.acceptedPeriod && filter.acceptedPeriod.length === 2) {
			const [from, to] = filter.acceptedPeriod;
			if (from && to) {
				qb.andWhere({ acceptedDate: { $gte: from, $lte: to } });
			} else if (from) {
				qb.andWhere({ acceptedDate: { $gte: from } });
			} else if (to) {
				qb.andWhere({ acceptedDate: { $lte: to } });
			}
		}

		// Защита от слишком больших выборок: лимит по умолчанию 1000 записей
		const MAX_RESULTS = 1000;
		qb.limit(MAX_RESULTS);

		return qb.getResultList();
	}

	/**
	 * Поиск записи по ID
	 *
	 * @param id - ID записи
	 * @returns Promise<ClientPotentialQueryEntity | null> - Найденная запись или null
	 */
	async findById(id: number): Promise<ClientPotentialQueryEntity | null> {
		return this.findOne({ id });
	}
}
