import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { RoleEntity } from './role.entity';
import { RoleFilterType } from './role.types';

/**
 * Role Repository
 *
 * @description Слой доступа к данным для Role.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class RoleRepository extends EntityRepository<RoleEntity> {
	/**
	 * Фильтрация Role по заданным критериям
	 *
	 * @param filter - Фильтр типа RoleFilterType
	 * @returns Promise<RoleEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: RoleFilterType = {}): Promise<RoleEntity[]> {
		const q: FilterQuery<RoleEntity> = {};

		// Фильтр по ID
		if (filter.ids && filter.ids.length > 0) {
			q.id = { $in: filter.ids };
		}

		// Фильтр по moduleId
		if (filter.moduleId !== undefined) {
			q.module = { id: filter.moduleId };
		}

		return this.find(q);
	}
}
