import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { CatalogProductRepository } from '@ets/service';

/**
 * DataLoader для батчинга проверки «товар в каталогах» по productId.
 * Устраняет N+1 при запросе inCatalogs для каждого offer в productOffer.offers.
 */
@Injectable({ scope: Scope.REQUEST })
export class ProductInCatalogsDataLoader {
	private loader: DataLoader<number, boolean>;

	constructor(
		private readonly em: EntityManager,
		private readonly catalogProductRepository: CatalogProductRepository,
	) {
		this.loader = new DataLoader<number, boolean>(async (productIds: readonly number[]) => {
			if (productIds.length === 0) return [];

			const ids = [...new Set(productIds)];
			const list = await this.catalogProductRepository.filter({ productIds: ids });
			await this.em.populate(list, ['product']);

			const productIdsInCatalogs = new Set<number>();
			for (const cp of list) {
				const id = cp.product?.id;
				if (id != null && Number.isFinite(id)) {
					productIdsInCatalogs.add(id);
				}
			}

			return productIds.map(id => productIdsInCatalogs.has(id));
		});
	}

	inCatalogs(): DataLoader<number, boolean> {
		return this.loader;
	}
}
