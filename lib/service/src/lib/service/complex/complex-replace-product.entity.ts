import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { ComplexReplaceEntity } from './complex-replace.entity';

@Entity({ schema: 'prdt', tableName: 'complex_replace_product' })
export class ComplexReplaceProductEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => ProductEntity })
	product!: ProductEntity;

	@Property({ default: 1 })
	quantity = 1;

	@Property({ default: true })
	isSource = true;

	@ManyToOne({
		entity: () => ComplexReplaceEntity,
		fieldName: 'complex_replace_id',
	})
	complexReplace!: ComplexReplaceEntity;

	@Property({ default: false })
	searchEnable = false;

	@Property({ nullable: true })
	number?: number;
}
