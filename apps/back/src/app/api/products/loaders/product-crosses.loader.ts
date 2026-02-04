import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { ProductEntity, ProductRepository, CatalogProductRepository } from '@ets/service';
import { ProductCrossesFilterInput } from '../model/product-crosses-filter.input';

type ProductCrossesKey = {
	productId: number;
	filter?: ProductCrossesFilterInput | null;
};

@Injectable({ scope: Scope.REQUEST })
export class ProductCrossesDataLoader {
	private crossesLoader: DataLoader<ProductCrossesKey, ProductEntity[], string>;

	constructor(
		private readonly em: EntityManager,
		private readonly productRepository: ProductRepository,
		private readonly catalogProductRepository: CatalogProductRepository,
	) {
		this.crossesLoader = new DataLoader<ProductCrossesKey, ProductEntity[], string>(
			async (keys: readonly ProductCrossesKey[]) => {
				if (keys.length === 0) return [];

				const productIds = keys.map(k => k.productId);
				const filter = keys[0]?.filter;
				const hasCatalogs = filter?.hasCatalogs;

				// Загружаем продукты с crossGroup
				const products = await this.productRepository.filter({ ids: productIds });
				await this.em.populate(products, ['crossGroup']);

				// Создаем мапу для быстрого поиска
				const productsMap = new Map<number, ProductEntity>();
				products.forEach(p => productsMap.set(p.id, p));

				// Группируем продукты по crossGroupId
				const productsByCrossGroup = new Map<number | null, ProductEntity[]>();
				for (const product of products) {
					const crossGroupId = product.crossGroup?.id ?? null;
					if (!productsByCrossGroup.has(crossGroupId)) {
						productsByCrossGroup.set(crossGroupId, []);
					}
					productsByCrossGroup.get(crossGroupId).push(product);
				}

				// Если фильтр hasCatalogs === true, нужно найти продукты через каталоги
				if (hasCatalogs === true) {
					// Получаем все crossGroupId, которые есть в каталогах
					const crossGroupIds = Array.from(productsByCrossGroup.keys()).filter(
						id => id !== null,
					) as number[];

					if (crossGroupIds.length === 0) {
						return keys.map(() => []);
					}

					// Находим все catalogProduct, где product.crossGroupId входит в список
					const catalogProducts = await this.catalogProductRepository.filter({
						crossGroupIds,
					});

					// Если нет продуктов в каталогах, сразу возвращаем пустые результаты
					if (catalogProducts.length === 0) {
						return keys.map(() => []);
					}

					// Populate только если есть результаты
					await this.em.populate(catalogProducts, ['product.crossGroup']);

					// Получаем уникальные productId из catalogProduct
					const productIdsInCatalogs = new Set<number>();
					for (const cp of catalogProducts) {
						if (cp.product?.id) {
							productIdsInCatalogs.add(cp.product.id);
						}
					}

					// Дополнительная проверка на случай, если после populate product стал null
					if (productIdsInCatalogs.size === 0) {
						return keys.map(() => []);
					}

					// Находим все продукты с этими productId, у которых crossGroupId совпадает
					const crossGroupIdsSet = new Set(crossGroupIds);
					const crossesProducts = await this.productRepository.filter({
						ids: Array.from(productIdsInCatalogs),
					});
					await this.em.populate(crossesProducts, ['crossGroup']);

					// Фильтруем продукты, оставляя только те, у которых crossGroupId совпадает
					const filteredCrosses = crossesProducts.filter(
						p => p.crossGroup?.id && crossGroupIdsSet.has(p.crossGroup.id),
					);

					// Группируем по crossGroupId
					const crossesByCrossGroup = new Map<number, ProductEntity[]>();
					for (const product of filteredCrosses) {
						const crossGroupId = product.crossGroup?.id;
						if (crossGroupId) {
							if (!crossesByCrossGroup.has(crossGroupId)) {
								crossesByCrossGroup.set(crossGroupId, []);
							}
							crossesByCrossGroup.get(crossGroupId).push(product);
						}
					}

					// Возвращаем результаты для каждого ключа
					return keys.map(key => {
						const product = productsMap.get(key.productId);
						if (!product || !product.crossGroup?.id) return [];
						const crossGroupId = product.crossGroup.id;
						const crosses = crossesByCrossGroup.get(crossGroupId) || [];
						// Исключаем сам продукт из результатов
						return crosses.filter(c => c.id !== product.id);
					});
				} else {
					// Если фильтра нет, просто возвращаем все продукты с таким же crossGroupId
					const crossGroupIds = Array.from(productsByCrossGroup.keys()).filter(
						id => id !== null,
					) as number[];

					if (crossGroupIds.length === 0) {
						return keys.map(() => []);
					}

					// Находим все продукты с такими же crossGroupId
					const allCrosses = await this.productRepository.filter({
						crossGroupIds,
					});
					await this.em.populate(allCrosses, ['crossGroup']);

					// Группируем по crossGroupId
					const crossesByCrossGroup = new Map<number, ProductEntity[]>();
					for (const product of allCrosses) {
						const crossGroupId = product.crossGroup?.id;
						if (crossGroupId) {
							if (!crossesByCrossGroup.has(crossGroupId)) {
								crossesByCrossGroup.set(crossGroupId, []);
							}
							crossesByCrossGroup.get(crossGroupId).push(product);
						}
					}

					// Возвращаем результаты для каждого ключа
					return keys.map(key => {
						const product = productsMap.get(key.productId);
						if (!product || !product.crossGroup?.id) return [];
						const crossGroupId = product.crossGroup.id;
						const crosses = crossesByCrossGroup.get(crossGroupId) || [];
						// Исключаем сам продукт из результатов
						return crosses.filter(c => c.id !== product.id);
					});
				}
			},
			{
				// Кэшируем по составному ключу (productId + hasCatalogs)
				cacheKeyFn: (key: ProductCrossesKey) => {
					const hasCatalogs = key.filter?.hasCatalogs;
					const hasCatalogsStr =
						hasCatalogs === true ? 'true' : hasCatalogs === false ? 'false' : 'null';
					return `${key.productId}_${hasCatalogsStr}`;
				},
			},
		);
	}

	crosses() {
		return this.crossesLoader;
	}
}
