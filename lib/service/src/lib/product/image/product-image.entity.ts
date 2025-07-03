import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product.entity';

@Entity({ schema: 'prdt', tableName: 'product_image' })
export class ProductImageEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => ProductEntity })
	product!: ProductEntity;

	@Property({ length: 255, fieldName: 'image_path' })
	path!: string;
}
