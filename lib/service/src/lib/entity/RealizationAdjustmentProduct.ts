import { Entity, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Product } from './Product';
import { RealizationAdjustment } from './RealizationAdjustment';

@Entity({ schema: 'ordr' })
@Unique({
	name: 'realization_adjustment_product_idx',
	properties: ['realizationAdjustment', 'product', 'positionNumber'],
})
export class RealizationAdjustmentProduct {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => RealizationAdjustment })
	realizationAdjustment!: RealizationAdjustment;

	@ManyToOne({ entity: () => Product })
	product!: Product;

	@Property({ nullable: true })
	qtyBefore?: number;

	@Property({ columnType: 'numeric', nullable: true })
	price?: string;

	@Property({ columnType: 'numeric', nullable: true })
	sumBefore?: string;

	@Property({ nullable: true })
	qtyAfter?: number;

	@Property({ columnType: 'numeric', nullable: true })
	sumAfter?: string;

	@Property({ nullable: true })
	qtyChange?: number;

	@Property({ columnType: 'numeric', nullable: true })
	sumChange?: string;

	@Property({ nullable: true })
	points?: number;

	@Property()
	positionNumber!: number;

	@Property({ nullable: true })
	realizationQty?: number;

	@Property({ columnType: 'numeric', nullable: true })
	realizationSum?: string;
}
