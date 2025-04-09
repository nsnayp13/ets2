import { EntityManager, QBFilterQuery, raw } from '@mikro-orm/postgresql';
import { RealizationEntity } from './realization.entity';
import { Injectable, NotFoundException } from '@nestjs/common';
import { RealizationFilterDto } from './realization-filter.dto';
import { RealizationSummaryFilterDto } from './realization-summary-filter.dto';

@Injectable()
export class RealizationService {
	constructor(private em: EntityManager) {}

	getFilterQuery(filter: RealizationFilterDto): QBFilterQuery<RealizationEntity> {
		const q: QBFilterQuery<RealizationEntity> = {};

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

	async filter(filter: RealizationFilterDto) {
		const qb = this.em.createQueryBuilder(RealizationEntity);
		qb.where(this.getFilterQuery(filter));
		return await qb.getResult();
	}

	async summary(filter: RealizationSummaryFilterDto) {
		const qb = this.em.createQueryBuilder(RealizationEntity, 'real');

		qb.leftJoin('partner', 'partner')
			.leftJoin('realizationProducts', 'rp')
			.leftJoin('rp.product', 'product')
			.leftJoin('product.brand', 'brand');

		let groupRaw!: string;
		if (filter.groupBy === 'authorId') {
			groupRaw = 'real.author_id';
		} else if (filter.groupBy === 'brandId') {
			groupRaw = 'brand.id';
		} else if (filter.groupBy === 'productId') {
			groupRaw = 'product.id';
		} else if (filter.groupBy === 'departmentId') {
			groupRaw = 'partner.id';
		}

		if (!groupRaw) {
			throw new NotFoundException(`Значение поля groupBy "${filter.groupBy}" нет в списке`);
		}

		qb.where(this.getFilterQuery(filter));
		return await qb
			.select([`${groupRaw} as ${filter.groupBy}`, raw('sum(rp.sum::int)')])
			.groupBy([groupRaw])
			.execute();
	}
}
