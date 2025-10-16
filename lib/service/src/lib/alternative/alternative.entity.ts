import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { AlternativeGroupEntity } from './alternative-group.entity';
import { ProductEntity } from '../product/product.entity';
import { AlternativeRepository } from './alternative.repository';

@Entity({
	schema: 'prdt',
	tableName: 'alternative_product',
	repository: () => AlternativeRepository,
})
export class AlternativeEntity {
	[OptionalProps]?: 'isVisible';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({
		entity: () => AlternativeGroupEntity,
		fieldName: 'alternative_group_id',
	})
	alternativeGroup!: AlternativeGroupEntity;

	@ManyToOne({ entity: () => ProductEntity })
	product!: ProductEntity;

	@Property({ length: 250, nullable: true })
	paramRelation?: string;

	@Property({ default: true })
	isVisible = true;
}
