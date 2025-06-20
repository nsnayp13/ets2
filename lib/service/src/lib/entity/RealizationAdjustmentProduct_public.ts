import { Entity, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Document } from './Document';
import { Product } from './Product';
import { Product1c } from './Product1c';

@Entity({ tableName: 'realization_adjustment_product' })
@Unique({
	name: 'realization_adjustment_product_idx1',
	properties: ['document', 'positionNumber', 'product'],
})
export class RealizationAdjustmentProduct_Public {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Document })
	document!: Document;

	@Property()
	positionNumber!: number;

	@ManyToOne({
		entity: () => Product,

		index: 'realization_adjustment_product_idx2',
	})
	product!: Product;

	@ManyToOne({ entity: () => Product1c, fieldName: 'product_1c_id' })
	product1c!: Product1c;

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
	qtyRealization?: number;

	@Property({ columnType: 'numeric', nullable: true })
	sumRealization?: string;
}
