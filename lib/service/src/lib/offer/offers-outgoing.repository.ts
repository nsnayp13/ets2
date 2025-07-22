import { EntityRepository } from '@mikro-orm/postgresql';
import { OffersOutgoingEntity } from './offers-outgoing.entity';

export class OffersOutgoingRepository extends EntityRepository<OffersOutgoingEntity> {
	async getAvitoPriceProducts(): Promise<OffersOutgoingEntity[]> {
		return this.find(
			{
				priceList: { id: 1575 },
			},
			{
				populate: [
					'product.crossGroup.products.images',
					'product.crossGroup.products.brand',
					'product.brand',
					'product.images',
				],
			},
		);
	}
}
