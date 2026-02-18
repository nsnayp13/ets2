import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { ComponentEntity } from './component.entity';
import { ComponentFilterType } from './component.types';

/**
 * Component Repository
 *
 * @description Слой доступа к данным для Component.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class ComponentRepository extends EntityRepository<ComponentEntity> {
	/**
	 * Фильтрация Component по заданным критериям
	 *
	 * @param filter - Фильтр типа ComponentFilterType
	 * @returns Promise<ComponentEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: ComponentFilterType = {}): Promise<ComponentEntity[]> {
		const q: FilterQuery<ComponentEntity> = {};

		// Фильтр по ID
		if (filter.ids && filter.ids.length > 0) {
			q.id = { $in: filter.ids };
		}

		// Фильтр по moduleId
		if (filter.moduleId !== undefined) {
			q.module = { id: filter.moduleId };
		}

		// Фильтр по name
		if (filter.name) {
			q.name = { $ilike: `%${filter.name}%` };
		}

		return this.find(q);
	}
}
