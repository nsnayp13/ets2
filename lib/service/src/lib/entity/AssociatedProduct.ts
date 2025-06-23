import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { Product } from './Product';

@Entity({ schema: 'prdt' })
@Unique({ name: 'associated_product_idx', properties: ['productIdMain', 'product'] })
export class AssociatedProduct {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({
		entity: () => Product,
		fieldName: 'product_id_main',
		nullable: true,
		index: 'product_assoc_idx',
	})
	productIdMain?: Product;

	@ManyToOne({ entity: () => Product, nullable: true })
	product?: Product;
}
