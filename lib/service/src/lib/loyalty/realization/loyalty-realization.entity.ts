import { Entity, ManyToOne, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../../product/product.entity';
import { RealizationEntity } from '../../realization/realization.entity';
import { LoyaltyRealizationRepository } from './loyalty-realization.repository';

@Entity({
	schema: 'public',
	tableName: 'loyalty_realization',
	repository: () => LoyaltyRealizationRepository,
})
export class LoyaltyRealizationEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@OneToOne({ entity: () => RealizationEntity })
	realization!: RealizationEntity;

	@ManyToOne({ entity: () => ProductEntity })
	product!: ProductEntity;

	@Property({ columnType: 'int2', nullable: true })
	qty?: number;
}
