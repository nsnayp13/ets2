import { Injectable } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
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
	async getOneChainByIds(ids: number[], user: AccountEntity): Promise<CatalogLevelChain[]> {
		if (ids.length === 0) {
			return [];
		}

		const idsStr = ids.join(',');
		const isManager = !!user;

		const query = `
			select f.id, f.parent_id, f.name, f.description, f.url, f.image_path, f.product_id,
				   f.product_number, f.top_id, f.catalog_level_type_id, f.is_found_product,
				   COALESCE((SELECT case when id is not null then true else false end FROM catalog.catalog_level i where f.id = i.parent_id limit 1), false) as has_child
			from (
				select c.id , c.parent_id, c.name, c.description, c.url, c.image_path, c.product_id,
					   c.product_number, c.top_id, c.catalog_level_type_id, x.is_found_product from (
					with RECURSIVE name_tree as (
						select id, parent_id, true as is_found_product, is_active
						from catalog.catalog_level
						where id IN (${idsStr}) and is_active = true
						union all
						select c.id, c.parent_id, false as is_found_product, c.is_active
						from catalog.catalog_level c
						join name_tree p on p.parent_id = c.id
					)
					select id,is_found_product
					from name_tree
					where is_active = true
					group by id, is_found_product
				) x
				left join catalog.catalog_level c on x.id = c.id
				where c.is_active = true ${isManager ? 'and c.allowed_for_managers = true' : 'and c.allowed_for_clients = true'}
			) f
			order by f.id
			limit 1000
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

		// Запрос 1: ищем через таблицу связей catalog_product
		const query1 = `
			select c.id, c.parent_id, c.name, c.description, c.url, c.image_path, c.product_id,
				   c.product_number, c.top_id, c.catalog_level_type_id,
				   true as is_found_product,
				   COALESCE((SELECT case when id is not null then true else false end FROM catalog.catalog_level i where c.id = i.parent_id limit 1), false) as has_child
			from catalog.catalog_product cp
			join catalog.catalog_level c on cp.catalog_level_id = c.id
			where cp.product_id = ${productId}
			  and c.is_active = true
			  ${isManager ? 'and c.allowed_for_managers = true' : 'and c.allowed_for_clients = true'}
			limit ${limit}
		`;

		// Запрос 2: ищем уровни каталога, которые содержат этот продукт
		const query2 = `
			select c.id, c.parent_id, c.name, c.description, c.url, c.image_path, c.product_id,
				   c.product_number, c.top_id, c.catalog_level_type_id,
				   true as is_found_product,
				   COALESCE((SELECT case when id is not null then true else false end FROM catalog.catalog_level i where c.id = i.parent_id limit 1), false) as has_child
			from catalog.catalog_level c
			where c.product_id = ${productId}
			  and c.is_active = true
			  ${isManager ? 'and c.allowed_for_managers = true' : 'and c.allowed_for_clients = true'}
			limit ${limit}
		`;

		// Объединяем результаты
		const result1 = await this.em.getConnection().execute(query1);
		const result2 = await this.em.getConnection().execute(query2);

		// Объединяем результаты и убираем дубликаты по id
		const combinedResults = [...result1, ...result2];
		const uniqueResults = combinedResults.filter(
			(item, index, self) => index === self.findIndex(t => t.id === item.id),
		);

		return uniqueResults.map((row: any) => ({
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
	async getAllCatalogLevels(limit = 1000, user: AccountEntity): Promise<CatalogLevelChain[]> {
		const isManager = !!user;

		const query = `
			select c.id, c.parent_id, c.name, c.description, c.url, c.image_path, c.product_id,
				   c.product_number, c.top_id, c.catalog_level_type_id,
				   false as is_found_product,
				   COALESCE((SELECT case when id is not null then true else false end FROM catalog.catalog_level i where c.id = i.parent_id limit 1), false) as has_child
			from catalog.catalog_level c
			where c.is_active = true ${isManager ? 'and c.allowed_for_managers = true' : 'and c.allowed_for_clients = true'}
			order by c.product_id nulls last, c.id
			limit ${limit}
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
	async getCatalogLevelsWithProducts(user: AccountEntity): Promise<CatalogLevelChain[]> {
		const isManager = !!user;

		const query = `
			select c.id, c.parent_id, c.name, c.description, c.url, c.image_path, c.product_id,
				   c.product_number, c.top_id, c.catalog_level_type_id,
				   false as is_found_product,
				   COALESCE((SELECT case when id is not null then true else false end FROM catalog.catalog_level i where c.id = i.parent_id limit 1), false) as has_child
			from catalog.catalog_level c
			where c.is_active = true
			  and c.product_id is not null
			  ${isManager ? 'and c.allowed_for_managers = true' : 'and c.allowed_for_clients = true'}
			order by c.product_id, c.id
			limit 50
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
}
