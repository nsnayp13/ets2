import { Entity, ManyToOne, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyProductEntity } from './loyalty-product.entity';
import { ProductEntity } from '../../product/product.entity';
import { LoyaltyProductParamRepository } from './loyalty-product-param.repository';

@Entity({
	schema: 'public',
	tableName: 'loyalty_product_param',
	repository: () => LoyaltyProductParamRepository,
})
export class LoyaltyProductParamEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => LoyaltyProductEntity })
	loyaltyProduct!: LoyaltyProductEntity;

	@Property({ nullable: true })
	paramValue: string | null = null;

	@OneToOne({ entity: () => ProductEntity })
	product!: ProductEntity;
}
