import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { LoyaltyParamValue } from './LoyaltyParamValue';
import { LoyaltyProduct } from './LoyaltyProduct';
import { Product } from './Product';

@Entity()
export class LoyaltyProductParamValue {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => LoyaltyProduct })
	loyaltyProduct!: LoyaltyProduct;

	@ManyToOne({ entity: () => Product })
	product!: Product;

	@ManyToOne({ entity: () => LoyaltyParamValue })
	paramValue!: LoyaltyParamValue;
}
