import { EntityRepository } from '@mikro-orm/postgresql';
import { TaskEntity } from './task.entity';
import { TaskFilterType } from './task.types';

/**
 * Task Repository
 *
 * @description Слой доступа к данным для Task.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class TaskRepository extends EntityRepository<TaskEntity> {
	/**
	 * Фильтрация Task по заданным критериям
	 *
	 * @param filter - Фильтр типа TaskFilterType
	 * @returns Promise<TaskEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: TaskFilterType): Promise<TaskEntity[]> {
		const qb = this.createQueryBuilder('task');

		if (filter.ids && filter.ids.length > 0) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.userIds && filter.userIds.length > 0) {
			qb.andWhere({ user: { id: { $in: filter.userIds } } });
		}

		if (filter.ownerIds && filter.ownerIds.length > 0) {
			qb.andWhere({ owner: { id: { $in: filter.ownerIds } } });
		}

		if (filter.entityTypeIds && filter.entityTypeIds.length > 0) {
			qb.andWhere({ entityType: { id: { $in: filter.entityTypeIds } } });
		}

		if (filter.entityIds && filter.entityIds.length > 0) {
			qb.andWhere({ entityId: { $in: filter.entityIds } });
		}

		if (filter.typeIds && filter.typeIds.length > 0) {
			qb.andWhere({ typeId: { $in: filter.typeIds } });
		}

		if (filter.priorityIds && filter.priorityIds.length > 0) {
			qb.andWhere({ priorityId: { $in: filter.priorityIds } });
		}

		if (filter.dateStart) {
			qb.andWhere({ dateStart: filter.dateStart });
		}

		if (filter.dateDeadline) {
			qb.andWhere({ dateDeadline: filter.dateDeadline });
		}

		if (filter.dateClose) {
			qb.andWhere({ dateClose: filter.dateClose });
		}

		if (filter.closed === true) {
			qb.andWhere({ dateClose: { $ne: null } });
		} else if (filter.closed === false) {
			qb.andWhere({ dateClose: null });
		}

		if (filter.typeNull === true) {
			qb.andWhere({ type: null });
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

		// Защита от слишком больших выборок: лимит по умолчанию 1000 записей
		// Если нужны все записи, используйте более специфичный фильтр
		const MAX_RESULTS = 1000;
		qb.limit(MAX_RESULTS);

		return qb.getResultList();
	}

	/**
	 * Поиск задачи по ID
	 *
	 * @param id - ID задачи
	 * @returns Promise<TaskEntity | null> - Найденная задача или null
	 */
	async findById(id: string): Promise<TaskEntity | null> {
		return this.findOne({ id });
	}
}
