import { Injectable } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { CatalogLevelEntity } from './catalog-level.entity';
import { AccountEntity } from '../account/account.entity';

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
	constructor(private readonly em: EntityManager) {}

	@CreateRequestContext()
	async getOneChainByIds(
		ids: number[],
		limit = 1000,
		user: AccountEntity,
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

		return result.map((row: any) => ({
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
		user: AccountEntity,
	): Promise<CatalogLevelChain[]> {
		const isManager = !!user;

		// Сначала ищем catalog_level_id для этого продукта через catalog_product
		const catalogProductQuery = `
			SELECT catalog_level_id 
			FROM catalog.catalog_product 
			WHERE product_id = ${productId} 
			LIMIT ${limit}
		`;

		const catalogResults = await this.em.getConnection().execute(catalogProductQuery);

		// Собираем ID уровней каталога из catalog_product
		const catalogLevelIds: number[] = [];
		catalogResults.forEach((row: any) => {
			catalogLevelIds.push(row.catalog_level_id);
		});

		// Если не нашли связей через catalog_product, ищем напрямую в catalog_level
		if (catalogLevelIds.length === 0) {
			const catalogLevels = await this.em.find(
				CatalogLevelEntity,
				{
					productId: productId,
					isActive: true,
					...(isManager ? { allowedForManagers: true } : { allowedForClients: true }),
				},
				{
					limit: limit,
				},
			);

			catalogLevels.forEach(level => {
				catalogLevelIds.push(level.id);
			});
		}

		// Если нашли ID, используем рекурсивный запрос для построения полной иерархии
		if (catalogLevelIds.length > 0) {
			return this.getOneChainByIds(catalogLevelIds, limit, user);
		}

		// Если ничего не нашли, возвращаем пустой массив
		return [];
	}

	@CreateRequestContext()
	async getAllCatalogLevels(limit = 1000, user: AccountEntity): Promise<CatalogLevelChain[]> {
		const isManager = !!user;

		const query = `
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
				false AS is_found_product,
				CASE 
					WHEN children.id IS NOT NULL THEN true 
					ELSE false 
				END AS has_child
			FROM catalog.catalog_level c
			LEFT JOIN catalog.catalog_level children 
				ON c.id = children.parent_id 
				AND children.is_active = true
			WHERE c.is_active = true 
			  ${isManager ? 'AND c.allowed_for_managers = true' : 'AND c.allowed_for_clients = true'}
			GROUP BY 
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
				children.id
			ORDER BY c.product_id NULLS LAST, c.id
			LIMIT ${limit}
		`;

		const result = await this.em.getConnection().execute(query);

		return result.map((row: any) => ({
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
			hasChild: row.has_child,
		}));
	}
}
