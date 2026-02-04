import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { ProductParamEntity } from '@ets/service';

/**
 * Product Params DataLoader
 *
 * Батчит загрузку параметров продуктов (ProductParamEntity[]) по productId.
 */
@Injectable({ scope: Scope.REQUEST })
export class ProductParamsDataLoader {
	private byProductLoader: DataLoader<number, ProductParamEntity[]>;

	constructor(private em: EntityManager) {
		this.byProductLoader = new DataLoader<number, ProductParamEntity[]>(
			async (productIds: readonly number[]) => {
				if (!productIds.length) return [];

				const params = await this.em.find(ProductParamEntity, {
					product: { id: { $in: [...productIds] } },
				});

				const map = new Map<number, ProductParamEntity[]>();
				for (const id of productIds) map.set(id, []);
				for (const param of params) {
					const productId = param.product?.id;
					if (productId != null && map.has(productId)) {
						map.get(productId).push(param);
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
