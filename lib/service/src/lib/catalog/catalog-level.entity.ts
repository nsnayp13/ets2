import { Entity, Index, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'catalog', tableName: 'catalog_level' })
export class CatalogLevelEntity {
	@PrimaryKey({ columnType: 'bigint', type: 'int' })
	id!: number;

	@Index({ name: 'catalog_level_idx_parent_id' })
	@Property({ columnType: 'bigint', nullable: true, fieldName: 'parent_id' })
	parentId: number | null;

	@Property({ columnType: 'varchar', nullable: true })
	name: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ columnType: 'varchar', nullable: true })
	url?: string;

	@Property({ columnType: 'timestamp', defaultRaw: 'now()', fieldName: 'dm' })
	dateModify!: Date;

	@Property({ columnType: 'bigint', nullable: true, fieldName: 'top_id' })
	topId: number | null;

	@Property({ columnType: 'int', nullable: true, fieldName: 'catalog_level_type_id' })
	catalogLevelTypeId: number | null;

	@Property({ columnType: 'varchar', nullable: true, fieldName: 'image_path' })
	imagePath?: string;

	@Index({ name: 'catalog_level_idx_product_id' })
	@Property({ columnType: 'bigint', nullable: true, fieldName: 'product_id' })
	productId: string | null;

	@Property({ columnType: 'varchar', nullable: true, fieldName: 'product_number' })
	productNumber?: string;

	@Property({ columnType: 'bigint', nullable: true, fieldName: 'original_product_id' })
	originalProductId: string | null;

	@Property({ columnType: 'varchar', nullable: true, fieldName: 'original_product_number' })
	originalProductNumber?: string;

	@Property({ default: false, fieldName: 'is_active' })
	isActive: boolean;

	@Property({ columnType: 'jsonb', nullable: true })
	info?: any;

	@Property({ default: true, fieldName: 'allowed_for_managers' })
	allowedForManagers: boolean;

	@Property({ default: true, fieldName: 'allowed_for_clients' })
	allowedForClients: boolean;
}
