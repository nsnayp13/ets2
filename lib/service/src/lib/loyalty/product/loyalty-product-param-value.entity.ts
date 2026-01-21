import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { LoyaltyParamValueEntity } from '../param/loyalty-param-value.entity';
import { LoyaltyProductEntity } from './loyalty-product.entity';
import { ProductEntity } from '../../product/product.entity';
import { LoyaltyProductParamValueRepository } from './loyalty-product-param-value.repository';

@Entity({
	schema: 'public',
	tableName: 'loyalty_product_param_value',
	repository: () => LoyaltyProductParamValueRepository,
})
export class LoyaltyProductParamValueEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => LoyaltyProductEntity })
	loyaltyProduct!: LoyaltyProductEntity;

	@ManyToOne({ entity: () => ProductEntity })
	product!: ProductEntity;

	@ManyToOne({ entity: () => LoyaltyParamValueEntity })
	paramValue!: LoyaltyParamValueEntity;
}
