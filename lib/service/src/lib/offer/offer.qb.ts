import { Injectable } from '@nestjs/common';
import { EntityManager, QBFilterQuery, QueryBuilder } from '@mikro-orm/postgresql';
import { OfferEntity } from './offer.entity';
import { OfferFilterType } from './offer-filter.type';
import { merge } from 'lodash';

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
		const where: QBFilterQuery<OfferEntity> = {};

		if (filter.ids?.length) {
			where.id = { $in: filter.ids };
		}

		if (filter.productIds?.length) {
			merge(where, { product: { id: { $in: filter.productIds } } });
		}

		if (filter.crossGroupIdOld) {
			merge(where, { product: { crossGroupIdOld: filter.crossGroupIdOld } });
		}

		if (filter.brandIds?.length) {
			merge(where, { product: { brand: { id: { $in: filter.brandIds } } } });
		}

		if (filter.priceListIds?.length) {
			merge(where, { priceList: { id: { $in: filter.priceListIds } } });
		}

		if (filter.priceListActive !== undefined) {
			merge(where, {
				priceList: {
					status: filter.priceListActive === true ? 'Wk' : 'Ch',
				},
			});
		}

		if (filter.inSale !== undefined) {
			merge(where, {
				isActual: filter.inSale,
				rest: { $gt: 0 },
				price: { $gt: 0 },
				priceList: { status: 'Wk' },
			});
		}

		if (filter.priceListTypeIds?.length) {
			merge(where, {
				priceList: {
					type: { id: { $in: filter.priceListTypeIds } },
				},
			});
		}

		if (filter.onlyLimitedOffers === true) {
			merge(where, {
				isShared: true,
			});
		}

		if (filter.departmentIds?.length) {
			merge(where, {
				priceList: {
					department: { $in: filter.departmentIds },
				},
			});
		}

		if (filter.crossGroupId !== undefined) {
			merge(where, {
				product: {
					crossGroup: {
						id: filter.crossGroupId,
						products: {
							id: { $nin: filter.excludeProductIds ?? [] },
						},
					},
				},
			});
		}

		if (filter.inStock !== undefined) {
			if (filter.departmentToId) {
				merge(where, {
					priceList: {
						department: {
							isFrom: {
								to: filter.departmentToId,
								srok: 0,
							},
						},
					},
				});
			} else {
				merge(where, {
					priceList: {
						department: {
							isFrom: { srok: 0 },
						},
					},
				});
			}
		}

		if (filter.inPartner !== undefined) {
			if (filter.departmentToId) {
				merge(where, {
					priceList: {
						department: {
							isFrom: {
								to: filter.departmentToId,
								srok: { $gte: 0 },
							},
						},
					},
				});
			} else {
				merge(where, {
					priceList: {
						department: {
							isFrom: { srok: { $gte: 0 } },
						},
					},
				});
			}
		}

		if (filter.basketIds?.length) {
			merge(where, {
				items: {
					status: { code: 'B.' },
					basket: {
						id: { $in: filter.basketIds },
					},
				},
			});
		}

		this.qb.where(where);
		return this;
	}
}
