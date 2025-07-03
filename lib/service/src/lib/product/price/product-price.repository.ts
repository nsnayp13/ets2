import { EntityRepository } from '@mikro-orm/postgresql';
import { ProductPriceEntity } from './product-price.entity';

export class ProductPriceRepository extends EntityRepository<ProductPriceEntity> {
	async getSpecialPriceProducts(productIds: number[]): Promise<ProductPriceEntity[]> {
		if (!productIds.length) return [];
		return this.find(
			{
				product: { id: { $in: productIds } },
				typeId: 8,
			},
			{ populate: ['product'] },
		);
	}
}
