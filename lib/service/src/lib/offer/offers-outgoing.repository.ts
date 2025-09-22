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

	// Новый метод для батчинга
	async getAvitoPriceProductsBatch(
		limit: number,
		offset: number,
	): Promise<OffersOutgoingEntity[]> {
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
				orderBy: { id: 'ASC' }, // Сортируем по ID для стабильной пагинации
				limit,
				offset,
			},
		);
	}

	// Метод для подсчета общего количества записей
	async getAvitoPriceProductsCount(): Promise<number> {
		return this.count({ priceList: { id: 1575 } });
	}
}
