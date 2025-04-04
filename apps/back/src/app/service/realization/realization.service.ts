import { EntityManager, FilterQuery } from '@mikro-orm/postgresql';
import { RealizationEntity } from './realization.entity';
// import { RealizationQB } from './realization.qb';
import { Injectable } from '@nestjs/common';
import { RealizationFilterDto } from './realization-filter.dto';

@Injectable()
export class RealizationService {
	constructor(private em: EntityManager) {}

	// async findByFilter(filter: RealizationFilterDto): Promise<RealizationEntity[]> {
	// 	const qb = new RealizationQB(this.em).create();
	//
	// 	const q = qb.findByParams(filter).qb;
	//
	// 	const realizations = await q.execute();
	// 	return realizations;
	// }

	getFilterQuery(filter: RealizationFilterDto): FilterQuery<RealizationEntity> {
		const q: FilterQuery<RealizationEntity> = {};

		if (filter.productIds) {
			q.realizationProducts = { product: { id: { $in: filter.productIds } } };
		}

		if (filter.brandIds) {
			q.realizationProducts = { product: { brand: { id: { $in: filter.brandIds } } } };
		}

		if (filter.period) {
			q.period = { $gte: filter.period[0], $lte: filter.period[1] };
		}

		return q;
	}
}
