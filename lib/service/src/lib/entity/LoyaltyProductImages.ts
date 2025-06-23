import { Entity, ManyToOne, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { LoyaltyProduct } from './LoyaltyProduct';

@Entity()
export class LoyaltyProductImages {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => LoyaltyProduct, ref: true })
	loyaltyProduct!: Ref<LoyaltyProduct>;

	@Property()
	name!: string;

	@Property()
	path!: string;
}
