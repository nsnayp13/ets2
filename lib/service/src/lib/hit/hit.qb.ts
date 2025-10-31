import { Injectable } from '@nestjs/common';
import { EntityManager, QBFilterQuery, QueryBuilder } from '@mikro-orm/postgresql';

import { HitEntity } from './hit.entity';
import { HitFilterType } from './hit-filter.type';
import { PeriodService } from '../utils/period.service';

@Injectable()
export class HitQb {
	qb: QueryBuilder<HitEntity>;

	constructor(
		private readonly em: EntityManager,
		private periodService: PeriodService,
	) {}

	create(): HitQb {
		this.qb = this.em.createQueryBuilder(HitEntity);
		return this;
	}

	/**
	 * @description Поиск по `HitEntity`
	 * */
	filter(filter: HitFilterType): HitQb {
		const where: QBFilterQuery<HitEntity> = {} as QBFilterQuery<HitEntity>;
		if (filter.ids && filter.ids.length > 0) {
			where.id = { $in: filter.ids };
		}
		if (filter.productIds && filter.productIds.length > 0) {
			where.product = { id: { $in: filter.productIds } };
		}
		if (filter.accountIds && filter.accountIds.length > 0) {
			where.account = { id: { $in: filter.accountIds } };
		}
		if (filter.brandIds && filter.brandIds.length > 0) {
			where.product = { brand: { id: { $in: filter.brandIds } } };
		}
		if (filter.period) {
			if (typeof filter.period === 'object') {
				where.dateCreate = { $gte: filter.period[0], $lte: filter.period[1] };
			} else {
				const period = this.periodService.toDate(filter.period);
				where.dateCreate = { $gte: period[0], $lte: period[1] };
			}
		}
		// Фильтр по наличию менеджера (isManager)
		if (filter.isManager !== undefined) {
			if (filter.isManager === true) {
				where.user = { $ne: null };
			} else {
				where.user = null;
			}
		}
		this.qb.where({ ...where });

		return this;
	}
}
