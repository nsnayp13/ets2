import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';

import { RealizationEntity } from '../realization/realization.entity';
import { ProductEntity } from '../testEntity/product.entity';

@Entity({ schema: 'ordr', tableName: 'realization_product' })
export class RealizationProductEntity {
	@ManyToOne({ entity: () => ProductEntity, index: 'realization_product_idx' })
	product!: ProductEntity;

	@Property({ columnType: 'numeric' })
	qty!: string;

	@Property({ columnType: 'numeric' })
	price!: string;

	@Property({ columnType: 'numeric' })
	sum!: string;

	@ManyToOne({ entity: () => RealizationEntity, index: 'realization_product_idx1' })
	realization!: RealizationEntity;

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ nullable: true })
	points?: number;

	@Property({ columnType: 'numeric', nullable: true })
	costSum?: string;

	@Property({ nullable: true })
	positionNumber?: number;

	@Property({ default: true })
	warehouseGoods = true;
}
