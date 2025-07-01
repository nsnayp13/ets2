import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { MovementEntity } from './movement.entity';

@Entity({ schema: 'alfa', tableName: 'movement_product' })
export class MovementProductEntity {
	@PrimaryKey({ columnType: 'bigint', type: 'int' })
	id!: number;

	@ManyToOne({ entity: () => ProductEntity, nullable: false })
	product!: ProductEntity;

	@ManyToOne({ entity: () => MovementEntity, nullable: false })
	movement!: MovementEntity;

	@Property({ type: 'int', nullable: false })
	qty!: number;
}
