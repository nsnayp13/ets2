import { EntityManager, FilterQuery } from '@mikro-orm/postgresql';

import { Injectable } from '@nestjs/common';
import { RealizationProductEntity } from './realization-product.entity';
import { RealizationProductFilterDto } from './realization-product-filter.dto';

@Injectable()
export class RealizationProductService {
	constructor(private em: EntityManager) {}

	getFilterQuery(filter: RealizationProductFilterDto): FilterQuery<RealizationProductEntity> {
		const q: FilterQuery<RealizationProductEntity> = {};
		if (filter?.brandIds?.length > 0) {
			q.product = { brand: { id: { $in: filter.brandIds } } };
		}

		if (filter?.productIds?.length > 0) {
			q.product = { id: { $in: filter.productIds } };
		}

		if (filter?.groupIds?.length > 0) {
			q.product = { groupId: { $in: filter.groupIds } };
		}

		return q;
	}
}
