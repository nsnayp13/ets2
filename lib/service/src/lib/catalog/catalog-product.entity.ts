import { Entity, Index, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { CatalogProductRepository } from './catalog-product.repository';

@Entity({
	schema: 'catalog',
	tableName: 'catalog_product',
	repository: () => CatalogProductRepository,
})
export class CatalogProductEntity {
	@PrimaryKey({ columnType: 'bigint', type: 'int' })
	id!: number;

	@Index({ name: 'catalog_product_idx_catalog_level_id' })
	@Property({ columnType: 'bigint', fieldName: 'catalog_level_id' })
	catalogLevelId!: number;

	@Property({ columnType: 'varchar', nullable: true })
	name?: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ columnType: 'varchar', nullable: true, fieldName: 'position_number' })
	positionNumber?: string;

	@Index({ name: 'catalog_product_idx_product_id' })
	@ManyToOne(() => ProductEntity, { nullable: true })
	product: ProductEntity | null;

	@Property({ columnType: 'bigint', nullable: true, fieldName: 'product_id', persist: false })
	productId: string | null;

	@Property({ columnType: 'bigint', nullable: true, fieldName: 'original_product_id' })
	originalProductId: string | null;

	@Property({ columnType: 'varchar', nullable: true })
	url?: string;

	@Property({ columnType: 'varchar', nullable: true })
	qty?: string;

	@Property({ columnType: 'timestamp', defaultRaw: 'now()', fieldName: 'dm' })
	dateModify!: Date;

	@Property({ default: true, fieldName: 'is_actuale' })
	isActual: boolean;

	@Property({ columnType: 'varchar', nullable: true, fieldName: 'product_number' })
	productNumber?: string;

	@Property({ columnType: 'varchar', nullable: true, fieldName: 'original_product_number' })
	originalProductNumber?: string;

	@Property({ columnType: 'numeric', nullable: true, fieldName: 'placemark_x' })
	placemarkX?: number;

	@Property({ columnType: 'numeric', nullable: true, fieldName: 'placemark_y' })
	placemarkY?: number;

	@Property({ columnType: 'numeric', nullable: true, fieldName: 'placemark_width' })
	placemarkWidth?: number;

	@Property({ columnType: 'numeric', nullable: true, fieldName: 'placemark_height' })
	placemarkHeight?: number;

	@Property({ columnType: 'jsonb', nullable: true })
	info?: any;
}
