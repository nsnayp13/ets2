import { EntityRepository } from '@mikro-orm/postgresql';
import { OfferEntity } from './offer.entity';
import { OfferFilterType } from './offer.types';

export class OfferRepository extends EntityRepository<OfferEntity> {
	async filter(filter: OfferFilterType): Promise<OfferEntity[]> {
		const where: any = {};

		if (filter.ids?.length) {
			where.id = { $in: filter.ids };
		}

		if (filter.productIds?.length) {
			where.product = { $in: filter.productIds };
		}

		if (filter.priceListIds?.length) {
			where.priceList = { $in: filter.priceListIds };
		}

		if (filter.brandIds?.length) {
			where.product = { brand: { $in: filter.brandIds } };
		}

		if (typeof filter.active === 'boolean') {
			where.isActual = filter.active;
		}

		return this.find(where);
	}
}
