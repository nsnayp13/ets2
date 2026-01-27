import { EntityRepository } from '@mikro-orm/postgresql';
import { DepartmentMapEntity } from './department-map.entity';
import { DepartmentMapFilterType } from './department-map.types';

/**
 * DepartmentMap Repository
 *
 * @description Слой доступа к данным для DepartmentMap.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class DepartmentMapRepository extends EntityRepository<DepartmentMapEntity> {
	/**
	 * Фильтрация DepartmentMap по заданным критериям
	 *
	 * @param filter - Фильтр типа DepartmentMapFilterType
	 * @returns Promise<DepartmentMapEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: DepartmentMapFilterType): Promise<DepartmentMapEntity[]> {
		const qb = this.createQueryBuilder('dm');

		if (filter.ids && filter.ids.length > 0) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.fromId) {
			qb.andWhere({ from: { id: filter.fromId } });
		}

		if (filter.toId) {
			qb.andWhere({ to: { id: filter.toId } });
		}

		if (filter.fromIds && filter.fromIds.length > 0) {
			qb.andWhere({ from: { id: { $in: filter.fromIds } } });
		}

		if (filter.toIds && filter.toIds.length > 0) {
			qb.andWhere({ to: { id: { $in: filter.toIds } } });
		}

		if (filter.active !== undefined) {
			qb.andWhere({ active: filter.active });
		}

		if (filter.airActive !== undefined) {
			qb.andWhere({ airActive: filter.airActive });
		}

		return qb.getResultList();
	}
}
