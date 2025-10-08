import { Injectable } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { CatalogLevelEntity } from './catalog-level.entity';
import { CatalogProductEntity } from './catalog-product.entity';
import { CatalogProductDto } from './catalog-product.interface';
import { UserEntity } from '../user/user.entity';
import { ProductStockService } from '../product/stock/product-stock.service';
import { StockType } from '../product/stock/stock-type.enum';

export interface CatalogLevelChain {
	id: number;
	parentId: number | null;
	name: string;
	description?: string;
	url?: string;
	imagePath?: string;
	productId: string | null;
	productNumber?: string;
	topId: number | null;
	catalogLevelTypeId: number | null;
	isFoundProduct: boolean;
	hasChild: boolean | null;
}

@Injectable()
export class CatalogLevelService {
	constructor(
		private readonly em: EntityManager,
		private readonly productStockService: ProductStockService,
	) {}

	@CreateRequestContext()
	async getOneChainByIds(
		ids: number[],
		limit = 1000,
		user: UserEntity,
	): Promise<CatalogLevelChain[]> {
		if (ids.length === 0) {
			return [];
		}

		const idsStr = ids.join(',');
		const isManager = !!user;

		const query = `
			SELECT
				f.id,
				f.parent_id,
				f.name,
				f.description,
				f.url,
				f.image_path,
				f.product_id,
				f.product_number,
				f.top_id,
				f.catalog_level_type_id,
				f.is_found_product,
				COALESCE(
					(SELECT CASE WHEN id IS NOT NULL THEN true ELSE false END
					 FROM catalog.catalog_level i
					 WHERE f.id = i.parent_id
					 LIMIT 1),
					false
				) AS has_child
			FROM (
				SELECT
					c.id,
					c.parent_id,
					c.name,
					c.description,
					c.url,
					c.image_path,
					c.product_id,
					c.product_number,
					c.top_id,
					c.catalog_level_type_id,
					x.is_found_product
				FROM (
					WITH RECURSIVE name_tree AS (
						SELECT
							id,
							parent_id,
							true AS is_found_product,
							is_active
						FROM catalog.catalog_level
						WHERE id IN (${idsStr})
						  AND is_active = true

						UNION ALL

						SELECT
							c.id,
							c.parent_id,
							false AS is_found_product,
							c.is_active
						FROM catalog.catalog_level c
						JOIN name_tree p ON p.parent_id = c.id
					)
					SELECT
						id,
						is_found_product
					FROM name_tree
					WHERE is_active = true
					GROUP BY id, is_found_product
				) x
				LEFT JOIN catalog.catalog_level c ON x.id = c.id
				WHERE c.is_active = true
				  ${isManager ? 'AND c.allowed_for_managers = true' : 'AND c.allowed_for_clients = true'}
			) f
			ORDER BY f.id
			LIMIT ${limit}
		`;

		const result = await this.em.getConnection().execute(query);

		return result.map(row => ({
			id: row.id,
			parentId: row.parent_id,
			name: row.name,
			description: row.description,
			url: row.url,
			imagePath: row.image_path,
			productId: row.product_id ? String(row.product_id) : null,
			productNumber: row.product_number,
			topId: row.top_id,
			catalogLevelTypeId: row.catalog_level_type_id,
			isFoundProduct: row.is_found_product,
			hasChild: row.has_child ?? false,
		}));
	}

	@CreateRequestContext()
	async getChainsByProductId(
		productId: string,
		limit = 1000,
		user: UserEntity,
	): Promise<CatalogLevelChain[]> {
		const isManager = !!user;

		// Выполняем оба запроса параллельно
		const [catalogProducts, catalogLevels] = await Promise.all([
			// Запрос 1: ищем через catalog_product
			this.em
				.createQueryBuilder(CatalogProductEntity, 'cp')
				.select(['cp.catalogLevelId'])
				.where({
					'cp.productId': productId,
					'cp.isActual': true,
				})
				.execute(),

			// Запрос 2: ищем напрямую в catalog_level
			this.em
				.createQueryBuilder(CatalogLevelEntity, 'c')
				.select(['c.id'])
				.where({
					'c.productId': productId,
					'c.isActive': true,
					...(isManager
						? { 'c.allowedForManagers': true }
						: { 'c.allowedForClients': true }),
				})
				.execute(),
		]);

		// Собираем все ID из обоих запросов и убираем дубликаты
		const catalogLevelIdsSet = new Set<number>([
			...catalogProducts.map((cp: { catalogLevelId: number }) => cp.catalogLevelId),
			...catalogLevels.map((level: { id: number }) => level.id),
		]);

		const catalogLevelIds = Array.from(catalogLevelIdsSet);

		// Если нашли ID, используем рекурсивный запрос для построения полной иерархии
		if (catalogLevelIds.length > 0) {
			return this.getOneChainByIds(catalogLevelIds, limit, user);
		}

		return [];
	}

	@CreateRequestContext()
	async getAllCatalogLevels(limit = 1000, user: UserEntity): Promise<CatalogLevelChain[]> {
		const isManager = !!user;

		// Получаем все уровни каталога
		const catalogLevels = await this.em
			.createQueryBuilder(CatalogLevelEntity, 'c')
			.where({
				'c.isActive': true,
				...(isManager ? { 'c.allowedForManagers': true } : { 'c.allowedForClients': true }),
			})
			.orderBy({ 'c.id': 'ASC' })
			.limit(limit)
			.execute();

		if (catalogLevels.length === 0) {
			return [];
		}

		// Получаем все ID для проверки hasChild
		const levelIds = catalogLevels.map((level: { id: number }) => level.id);

		// Находим все родительские ID, которые имеют детей
		const parentsWithChildren = await this.em
			.createQueryBuilder(CatalogLevelEntity, 'c')
			.select(['c.parentId'])
			.where({
				'c.parentId': { $in: levelIds },
				'c.isActive': true,
			})
			.groupBy(['c.parentId'])
			.execute<Array<{ parentId: number | null }>>();

		// Создаем Set для быстрого поиска
		const parentsWithChildrenSet = new Set(
			parentsWithChildren
				.map(child => child.parentId)
				.filter((id): id is number => id !== null),
		);

		// Формируем результат
		return catalogLevels.map((level: any) => ({
			id: level.id,
			parentId: level.parent_id,
			name: level.name,
			description: level.description,
			url: level.url,
			imagePath: level.image_path,
			productId: level.product_id ? String(level.product_id) : null,
			productNumber: level.product_number,
			topId: level.top_id,
			catalogLevelTypeId: level.catalog_level_type_id,
			isFoundProduct: false,
			hasChild: parentsWithChildrenSet.has(level.id),
		}));
	}

	@CreateRequestContext()
	async getCatalogProductsByLevelId(
		catalogLevelId: number,
		departmentId?: number,
	): Promise<CatalogProductDto[]> {
		const catalogProducts = await this.em.find(
			CatalogProductEntity,
			{
				catalogLevelId: catalogLevelId,
				isActual: true,
			},
			{
				populate: ['product', 'product.brand', 'product.images'],
				orderBy: { positionNumber: 'ASC', id: 'ASC' },
			},
		);

		// Если передан departmentId, получаем stockType для всех продуктов
		const productsWithStockType = new Map<number, StockType>();
		if (departmentId) {
			const productIds = catalogProducts
				.map(cp => cp.product?.id)
				.filter((id): id is number => id !== undefined);

			if (productIds.length > 0) {
				const productsWithStock = await this.productStockService.getProductsWithStockType(
					productIds,
					departmentId,
				);

				productsWithStock.forEach(p => {
					if (p.id && p.stockType) {
						productsWithStockType.set(p.id, p.stockType);
					}
				});
			}
		}

		return catalogProducts.map(
			(cp): CatalogProductDto => ({
				id: cp.id,
				catalogProductId: cp.id,
				catalogLevelId: cp.catalogLevelId,
				name: cp.name,
				description: cp.description,
				positionNumber: cp.positionNumber,
				productId: cp.product?.id ? String(cp.product.id) : null,
				productIdInt: cp.product?.id || null,
				productNumber: cp.productNumber,
				originalProductId: cp.originalProductId,
				originalProductNumber: cp.originalProductNumber,
				url: cp.url,
				qty: cp.qty,
				isActual: cp.isActual,
				placemarkX: cp.placemarkX ? Number(cp.placemarkX) : null,
				placemarkY: cp.placemarkY ? Number(cp.placemarkY) : null,
				placemarkWidth: cp.placemarkWidth ? Number(cp.placemarkWidth) : null,
				placemarkHeight: cp.placemarkHeight ? Number(cp.placemarkHeight) : null,
				info: cp.info ? JSON.stringify(cp.info) : null,
				oem: cp.product?.oem || null,
				brand: cp.product?.brand?.code || null,
				images:
					cp.product?.images?.getItems().map(img => ({
						link: img.path,
						description: img.path,
					})) || [],
				stockType: cp.product?.id ? productsWithStockType.get(cp.product.id) : undefined,
			}),
		);
	}

	@CreateRequestContext()
	async getCatalogLevelIdsByProductId(productId: string): Promise<number[]> {
		// Выполняем оба запроса параллельно
		const [catalogProducts, catalogLevels] = await Promise.all([
			// Запрос 1: ищем через catalog_product
			this.em
				.createQueryBuilder(CatalogProductEntity, 'cp')
				.select(['cp.catalogLevelId'])
				.where({
					'cp.productId': productId,
					'cp.isActual': true,
				})
				.execute(),

			// Запрос 2: ищем напрямую в catalog_level
			this.em
				.createQueryBuilder(CatalogLevelEntity, 'c')
				.select(['c.id'])
				.where({
					'c.productId': productId,
					'c.isActive': true,
				})
				.execute(),
		]);

		// Собираем все ID из обоих запросов и убираем дубликаты
		const catalogLevelIdsSet = new Set<number>([
			...catalogProducts.map((cp: { catalogLevelId: number }) => cp.catalogLevelId),
			...catalogLevels.map((level: { id: number }) => level.id),
		]);

		return Array.from(catalogLevelIdsSet);
	}
}
