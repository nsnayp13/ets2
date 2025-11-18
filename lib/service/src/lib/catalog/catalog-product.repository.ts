import { EntityRepository, FilterQuery } from '@mikro-orm/postgresql';
import { CatalogProductEntity } from './catalog-product.entity';
import { CatalogProductFilterType } from './catalog-product.types';

/**
 * CatalogProduct Repository
 *
 * @description Слой доступа к данным для CatalogProduct.
 * Возвращает чистые Entity БЕЗ populate связей.
 * Решение о populate принимает вызывающий контекст (Service, DataLoader, Resolver).
 */
export class CatalogProductRepository extends EntityRepository<CatalogProductEntity> {
	/**
	 * Фильтрация CatalogProduct по заданным критериям
	 *
	 * @param filter - Фильтр типа CatalogProductFilterType
	 * @returns Promise<CatalogProductEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter: CatalogProductFilterType = {}): Promise<CatalogProductEntity[]> {
		const q: FilterQuery<CatalogProductEntity> = {};

		// Фильтр по ID
		if (filter.ids && filter.ids.length > 0) {
			q.id = { $in: filter.ids };
		}

		// Фильтр по catalogLevelIds
		if (filter.catalogLevelIds && filter.catalogLevelIds.length > 0) {
			q.catalogLevelId = { $in: filter.catalogLevelIds };
		}

		// Фильтр по productIds
		if (filter.productIds && filter.productIds.length > 0) {
			q.product = { id: { $in: filter.productIds } };
		}

		// Фильтр по crossGroupIds (через связь product.crossGroup)
		// Используем QueryBuilder для оптимизации JOIN запроса
		if (filter.crossGroupIds && filter.crossGroupIds.length > 0) {
			const qb = this.createQueryBuilder('cp');
			qb.innerJoin('cp.product', 'p');
			qb.innerJoin('p.crossGroup', 'cg');
			qb.where({ 'cg.id': { $in: filter.crossGroupIds } });

			// Применяем другие фильтры, если они есть
			if (filter.ids && filter.ids.length > 0) {
				qb.andWhere({ 'cp.id': { $in: filter.ids } });
			}
			if (filter.catalogLevelIds && filter.catalogLevelIds.length > 0) {
				qb.andWhere({ 'cp.catalogLevelId': { $in: filter.catalogLevelIds } });
			}
			if (filter.productIds && filter.productIds.length > 0) {
				qb.andWhere({ 'p.id': { $in: filter.productIds } });
			}

			return qb.getResult();
		}

		return this.find(q);
	}
}
