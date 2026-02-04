import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { ProductImageEntity } from '@ets/service';

/**
 * Product Images DataLoader
 *
 * Батчит загрузку изображений продуктов (ProductImageEntity[]) по productId.
 */
@Injectable({ scope: Scope.REQUEST })
export class ProductImagesDataLoader {
	private byProductLoader: DataLoader<number, ProductImageEntity[]>;

	constructor(private em: EntityManager) {
		this.byProductLoader = new DataLoader<number, ProductImageEntity[]>(
			async (productIds: readonly number[]) => {
				if (!productIds.length) return [];

				const images = await this.em.find(ProductImageEntity, {
					product: { id: { $in: [...productIds] } },
				});

				const map = new Map<number, ProductImageEntity[]>();
				for (const id of productIds) map.set(id, []);
				for (const image of images) {
					const productId = image.product?.id;
					if (productId != null && map.has(productId)) {
						map.get(productId).push(image);
					}
				}
				return productIds.map(id => map.get(id) ?? []);
			},
		);
	}

	byProduct() {
		return this.byProductLoader;
	}
}
