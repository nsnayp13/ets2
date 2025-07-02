import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';

@Entity({ tableName: 'product_price' })
export class ProductPriceEntity {
	@PrimaryKey({ type: 'number' })
	id!: number;

	@ManyToOne(() => ProductEntity)
	product!: ProductEntity;

	@Property({ type: 'decimal', precision: 15, scale: 2, nullable: true })
	price?: number;

	@Property({ type: 'number', nullable: true, fieldName: 'product_price_type_id' })
	typeId?: number;
}
