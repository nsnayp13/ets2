import { Entity, ManyToOne, PrimaryKey, Property, Ref, Unique } from '@mikro-orm/core';
import { Partner } from './Partner';
import { Product } from './Product';

@Entity({ schema: 'public' })
@Unique({ name: 'loyalty_product_offer_idx', properties: ['department', 'product'] })
export class LoyaltyProductOffer {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => Product, ref: true })
	product!: Ref<Product>;

	@ManyToOne({ entity: () => Partner, ref: true })
	department!: Ref<Partner>;

	@Property({ columnType: 'int2' })
	qty!: number;

	@Property({ columnType: 'int2' })
	qtyReserve!: number;

	@Property({ columnType: 'int2' })
	qtyReserveTransit!: number;

	@Property({ columnType: 'int2' })
	qtyTransit!: number;
}
