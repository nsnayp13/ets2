import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';

@Entity({ schema: 'prdt', tableName: 'associated_product' })
export class AssociatedEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({
		entity: () => ProductEntity,
		fieldName: 'product_id_main',
		nullable: true,
	})
	productMain?: ProductEntity;

	@ManyToOne({ entity: () => ProductEntity, nullable: true })
	product?: ProductEntity;
}
