import { Injectable } from '@nestjs/common';
import { EntityManager, QBFilterQuery, QueryBuilder } from '@mikro-orm/postgresql';
import { OfferEntity } from './offer.entity';
import { OfferFilterType } from './offer-filter.type';

@Injectable()
export class OfferQb {
	qb: QueryBuilder<OfferEntity>;

	constructor(private readonly em: EntityManager) {}

	create(): OfferQb {
		this.qb = this.em.createQueryBuilder(OfferEntity, 'o');
		return this;
	}

	/**
	 * @description Поиск по `OfferEntity`
	 * */
	filter(filter: OfferFilterType): OfferQb {
		const where: QBFilterQuery<OfferEntity> = {} as QBFilterQuery<OfferEntity>;
		if (filter.ids && filter.ids.length > 0) {
			where.id = { $in: filter.ids };
		}
		if (filter.productIds && filter.productIds.length > 0) {
			where.product = { id: { $in: filter.productIds } };
		}
		if (filter.crossGroupIdOld) {
			where.product = { crossGroupIdOld: filter.crossGroupIdOld };
		}
		if (filter.brandIds && filter.brandIds.length > 0) {
			where.product = { brand: { id: { $in: filter.brandIds } } };
		}
		if (filter.priceListIds && filter.priceListIds.length > 0) {
			where.priceList = { id: { $in: filter.priceListIds } };
		}
		if (filter.priceListActive !== undefined) {
			where.priceList = { status: filter.priceListActive === true ? 'Wk' : 'Ch' };
		}
		if (filter.inSale !== undefined) {
			where.isActual = filter.inSale;
			where.rest = { $gt: 0 };
			where.priceList = { status: 'Wk' };
		}
		if (filter.departmentIds !== undefined) {
			where.priceList = { department: { $in: filter.departmentIds } };
		}

		if (filter.crossGroupId !== undefined) {
			where.product = {
				crossGroup: {
					id: filter.crossGroupId,
					products: { id: { $nin: filter.excludeProductIds } },
				},
			};
		}

		if (filter.inStock !== undefined) {
			if (filter.departmentToIds) {
				where.priceList = {
					department: {
						isFrom: { to: { $in: filter.departmentToIds }, srok: 0 },
					},
				};
			} else {
				where.priceList = {
					department: {
						isFrom: { srok: 0 },
					},
				};
			}
		}
		if (filter.inPartner !== undefined) {
			if (filter.departmentToIds) {
				where.priceList = {
					department: {
						isFrom: { to: { $in: filter.departmentToIds }, srok: { $gte: 0 } },
					},
				};
			} else {
				where.priceList = {
					department: {
						isFrom: { srok: { $gte: 0 } },
					},
				};
			}
		}

		this.qb.where({ ...where });

		return this;
	}
}
