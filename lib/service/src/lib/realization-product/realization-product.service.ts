import { EntityManager, FilterQuery } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { RealizationProductEntity } from './realization-product.entity';
import { RealizationProductQueryFilterInterface } from './realization-product-filter.interface';

@Injectable()
export class RealizationProductService {
	constructor(private em: EntityManager) {}

	getFilterQuery(
		filter: RealizationProductQueryFilterInterface,
	): FilterQuery<RealizationProductEntity> {
		const q: FilterQuery<RealizationProductEntity> = {};

		// Создаем объект для фильтров по продуктам
		const productFilters: Record<string, any> = {};

		if (filter?.brandIds?.length > 0) {
			productFilters.brand = { id: { $in: filter.brandIds } };
		}

		if (filter?.productIds?.length > 0) {
			productFilters.id = { $in: filter.productIds };
		}

		if (filter?.groupIds?.length > 0) {
			productFilters.groupId = { $in: filter.groupIds };
		}

		// Если есть фильтры по продуктам, добавляем их в запрос
		if (Object.keys(productFilters).length > 0) {
			q.product = productFilters;
		}

		console.log('RealizationProductService.getFilterQuery - Input filter:', filter);
		console.log(
			'RealizationProductService.getFilterQuery - Generated query:',
			JSON.stringify(q, null, 2),
		);

		return q;
	}
}
