import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyProductEntity } from './loyalty-product.entity';
import { LoyaltyProductImagesRepository } from './loyalty-product-images.repository';

@Entity({
	schema: 'public',
	tableName: 'loyalty_product_images',
	repository: () => LoyaltyProductImagesRepository,
})
/**
 * @deprecated Legacy source of loyalty images.
 * New flow uses `LoyaltyProductEntity.fileIds` -> `public.file`.
 */
export class LoyaltyProductImagesEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => LoyaltyProductEntity })
	loyaltyProduct!: LoyaltyProductEntity;

	@Property()
	name!: string;

	@Property()
	path!: string;
}
