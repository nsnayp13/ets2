import { Injectable } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { CatalogLevelEntity } from './catalog-level.entity';
import { CatalogProductEntity } from './catalog-product.entity';
import { CatalogProductDto } from './catalog-product.interface';
import { UserEntity } from '../user/user.entity';
import { ProductStockService } from '../product/stock/product-stock.service';
import { StockType } from '../product/stock/stock-type.enum';
import { HitEntity } from '../hit/hit.entity';
import { ItemEntity } from '../item/item.entity';
import { ItemStatusEntity } from '../item/item-status.entity';
import { CatalogProductActionType } from './catalog-product-action-type.enum';
import { ProductEntity } from '../product/product.entity';

const CATALOG_TOP_ID = 9009337;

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
	hitsCount?: number | null;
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
			hitsCount: null,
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
	async getChainsByHitId(
		hitId: number,
		limit = 1000,
		user: UserEntity,
	): Promise<CatalogLevelChain[]> {
		const safeHitId = Number(hitId);
		if (!Number.isInteger(safeHitId)) {
			return [];
		}

		const isManager = !!user;
		const allowedClause = isManager
			? 'cl.allowed_for_managers = true'
			: 'cl.allowed_for_clients = true';

		const query = `
			WITH c AS (
				SELECT
					h1.id AS hit_id,
					p1.id AS product_id,
					p1.cross_group_id,
					cp.catalog_level_id
				FROM hstry.hit h
				LEFT JOIN hstry.hit h1
					ON h.customer_id = h1.customer_id
					AND h.dc::date = h1.dc::date
				LEFT JOIN prdt.product p ON p.id = h1.product_id
				LEFT JOIN prdt.product p1 ON p1.cross_group_id = p.cross_group_id
				LEFT JOIN catalog.catalog_product cp ON cp.original_product_id = p1.id
				LEFT JOIN catalog.catalog_level cl ON cl.id = cp.catalog_level_id
				WHERE h.id = ${safeHitId}
					AND h.product_id IS NOT NULL
					AND h1.product_id IS NOT NULL
					AND p1.id IS NOT NULL
					AND cp.catalog_level_id IS NOT NULL
					AND cl.top_id = ${CATALOG_TOP_ID}
					AND ${allowedClause}
			)
			SELECT
				x.catalog_level_id,
				x.hits_count
			FROM (
				SELECT
					catalog_level_id,
					COUNT(cross_group_id) AS hits_count
				FROM c
				GROUP BY catalog_level_id
			) x
			LEFT JOIN c ON c.catalog_level_id = x.catalog_level_id
			WHERE x.hits_count > 1
				AND c.hit_id = ${safeHitId}
			ORDER BY x.hits_count DESC
		`;

		const raw = await this.em.getConnection().execute(query);

		const hitsCountMap = new Map<number, number>();
		for (const row of raw as Array<{ catalog_level_id: number; hits_count: number }>) {
			if (row.catalog_level_id !== null && row.catalog_level_id !== undefined) {
				const catalogLevelId = Number(row.catalog_level_id);
				hitsCountMap.set(catalogLevelId, Number(row.hits_count));
			}
		}

		if (hitsCountMap.size === 0) {
			return [];
		}

		const catalogLevelIds = Array.from(hitsCountMap.keys());
		const chains = await this.getOneChainByIds(catalogLevelIds, limit, user);

		return chains.map(chain => ({
			...chain,
			hitsCount: hitsCountMap.get(chain.id) ?? chain.hitsCount ?? null,
		}));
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
			hitsCount: null,
		}));
	}

	@CreateRequestContext()
	async getCatalogProductsByLevelId(
		catalogLevelId: number,
		departmentId?: number,
		hitId?: number,
	): Promise<CatalogProductDto[]> {
		const catalogProducts = await this.em.find(
			CatalogProductEntity,
			{
				catalogLevelId: catalogLevelId,
				isActual: true,
			},
			{
				populate: ['product', 'product.brand', 'product.images', 'product.crossGroup'],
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

		// Если передан hitId (в т.ч. 0), получаем информацию о хитах и заказах
		// ВАЖНО: Для формирования actionType используется аккаунт из хита, а не из контекста
		const actionTypeMap = new Map<number, CatalogProductActionType>();
		if (typeof hitId === 'number' && !Number.isNaN(hitId)) {
			const anchorHit = await this.em.findOne(
				HitEntity,
				{ id: hitId },
				{ populate: ['account'] },
			);
			if (anchorHit) {
				// Получаем дату начала дня для сравнения
				const hitDate = new Date(anchorHit.dateCreate);
				hitDate.setHours(0, 0, 0, 0);
				const hitDateEnd = new Date(hitDate);
				hitDateEnd.setHours(23, 59, 59, 999);

				// Получаем все хиты того же клиента и даты
				// Используем аккаунт из хита для проверки actionType
				const accountId = anchorHit.account.id;
				const hits = await this.em.find(
					HitEntity,
					{
						account: accountId,
						dateCreate: {
							$gte: hitDate,
							$lte: hitDateEnd,
						},
					},
					{
						populate: ['product', 'product.crossGroup'],
					},
				);

				// Получаем статус 'O.' для проверки заказов
				const orderStatus = await this.em.findOne(ItemStatusEntity, { code: 'O.' });

				// Создаем мапу hitId -> crossGroupId для быстрого поиска
				const hitCrossGroupMap = new Map<number, number | null>();
				const hitIds: number[] = [];
				for (const hit of hits) {
					const crossGroupId = hit.product?.crossGroup?.id ?? null;
					hitCrossGroupMap.set(hit.id, crossGroupId);
					hitIds.push(hit.id);
				}

				// Получаем все заказы для этих хитов одним запросом (populate hit чтобы item.hit.id был доступен)
				const orderedHitIds = new Set<number>();
				if (orderStatus && hitIds.length > 0) {
					const orderItems = await this.em.find(
						ItemEntity,
						{
							hit: { $in: hitIds },
							status: orderStatus,
						},
						{ populate: ['hit'] },
					);
					orderItems.forEach(item => {
						if (item.hit?.id != null) orderedHitIds.add(item.hit.id);
					});
				}

				// Множества productId по статусу хита (для подсветки по прямому совпадению продукта)
				const orderedProductIds = new Set<number>();
				const hitProductIds = new Set<number>();
				for (const hit of hits) {
					const pid = hit.product?.id;
					if (pid != null) {
						if (orderedHitIds.has(hit.id)) {
							orderedProductIds.add(pid);
						} else {
							hitProductIds.add(pid);
						}
					}
				}

				// Добавляем в множества все продукты из тех же cross_group, что и хиты (чтобы все позиции каталога в группе подсвечивались)
				const hitCrossGroupIds = [
					...new Set(
						hits
							.map(h => h.product?.crossGroup?.id)
							.filter((id): id is number => id != null),
					),
				];
				if (hitCrossGroupIds.length > 0) {
					const productsInHitGroups = await this.em.find(
						ProductEntity,
						{ crossGroup: { id: { $in: hitCrossGroupIds } } },
						{ populate: ['crossGroup'], fields: ['id'] },
					);
					const crossGroupOrdered = new Set<number>();
					const crossGroupHasHit = new Set<number>();
					for (const hit of hits) {
						const cgId = hit.product?.crossGroup?.id;
						if (cgId != null && !Number.isNaN(Number(cgId))) {
							const n = Number(cgId);
							crossGroupHasHit.add(n);
							if (orderedHitIds.has(hit.id)) crossGroupOrdered.add(n);
						}
					}
					for (const p of productsInHitGroups) {
						const cgId = p.crossGroup?.id;
						const cgNum =
							cgId != null && !Number.isNaN(Number(cgId)) ? Number(cgId) : null;
						if (cgNum != null && p.id != null) {
							if (crossGroupOrdered.has(cgNum)) {
								orderedProductIds.add(p.id);
							} else if (crossGroupHasHit.has(cgNum)) {
								hitProductIds.add(p.id);
							}
						}
					}
				}

				// Собираем все originalProductId (для cross_group и для fallback по productId)
				const originalProductIds = catalogProducts
					.filter(cp => cp.originalProductId)
					.map(cp => Number(cp.originalProductId))
					.filter((id): id is number => !isNaN(id));

				// Загружаем продукты по originalProductId одним запросом
				const originalProductsMap = new Map<number, ProductEntity>();
				if (originalProductIds.length > 0) {
					const originalProducts = await this.em.find(
						ProductEntity,
						{ id: { $in: originalProductIds } },
						{ populate: ['crossGroup'] },
					);
					originalProducts.forEach(p => {
						originalProductsMap.set(p.id, p);
					});
				}

				// Для каждого товара проверяем, есть ли хит с таким же cross_group_id.
				// Учитываем все подходящие хиты: если хотя бы один заказан — статус ORDER, иначе HIT.
				for (const cp of catalogProducts) {
					// Используем product или originalProduct (как в PHP: COALESCE(cp.product_id, cp.original_product_id))
					const product =
						cp.product ||
						(cp.originalProductId
							? originalProductsMap.get(Number(cp.originalProductId))
							: null);
					const productCrossGroupId = product?.crossGroup?.id;
					const cgNum =
						productCrossGroupId != null && !Number.isNaN(Number(productCrossGroupId))
							? Number(productCrossGroupId)
							: null;
					if (cgNum != null) {
						let hasOrder = false;
						let hasHit = false;
						for (const [hId, hCrossGroupId] of hitCrossGroupMap.entries()) {
							if (Number(hCrossGroupId) === cgNum) {
								if (orderedHitIds.has(hId)) {
									hasOrder = true;
								} else {
									hasHit = true;
								}
							}
						}
						if (hasOrder) {
							actionTypeMap.set(cp.id, CatalogProductActionType.ORDER);
						} else if (hasHit) {
							actionTypeMap.set(cp.id, CatalogProductActionType.HIT);
						}
					}
				}

				// Дополнительно: подсветка по прямому совпадению productId (основной и original)
				for (const cp of catalogProducts) {
					if (actionTypeMap.has(cp.id)) continue;
					const mainId = cp.product?.id ?? null;
					const originalId =
						cp.originalProductId != null
							? originalProductsMap.get(Number(cp.originalProductId))?.id ?? null
							: null;
					const ids = [mainId, originalId].filter((id): id is number => id != null);
					let isOrder = false;
					let isHit = false;
					for (const pid of ids) {
						if (orderedProductIds.has(pid)) isOrder = true;
						if (hitProductIds.has(pid)) isHit = true;
					}
					if (isOrder) {
						actionTypeMap.set(cp.id, CatalogProductActionType.ORDER);
					} else if (isHit) {
						actionTypeMap.set(cp.id, CatalogProductActionType.HIT);
					}
				}

				// Распространение по плейсмарку: если на одной точке одна позиция пробита/куплена — помечаем все позиции на этой точке (ключ — округлённые координаты)
				const roundPlace = (v: number) =>
					Number.isFinite(v) ? Math.round(v * 100) / 100 : 0;
				const placemarkToAction = new Map<string, CatalogProductActionType>();
				for (const cp of catalogProducts) {
					const at = actionTypeMap.get(cp.id);
					if (at == null) continue;
					const key = `${roundPlace(Number(cp.placemarkX ?? 0))}_${roundPlace(Number(cp.placemarkY ?? 0))}`;
					const existing = placemarkToAction.get(key);
					if (
						existing === CatalogProductActionType.ORDER ||
						at === CatalogProductActionType.ORDER
					) {
						placemarkToAction.set(key, CatalogProductActionType.ORDER);
					} else if (!existing) {
						placemarkToAction.set(key, at);
					}
				}
				for (const cp of catalogProducts) {
					if (actionTypeMap.has(cp.id)) continue;
					const key = `${roundPlace(Number(cp.placemarkX ?? 0))}_${roundPlace(Number(cp.placemarkY ?? 0))}`;
					const at = placemarkToAction.get(key);
					if (at) actionTypeMap.set(cp.id, at);
				}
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
				productIdInt: cp.product?.id ? String(cp.product.id) : null,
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
				actionType: actionTypeMap.get(cp.id),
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
