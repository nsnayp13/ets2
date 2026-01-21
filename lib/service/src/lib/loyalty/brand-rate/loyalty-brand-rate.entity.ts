import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyEntity } from '../loyalty.entity';
import { BrandEntity } from '../../testEntity/brand.entity';
import { LoyaltyBrandRateRepository } from './loyalty-brand-rate.repository';

@Entity({
	schema: 'public',
	tableName: 'loyalty_brand_rate',
	repository: () => LoyaltyBrandRateRepository,
})
export class LoyaltyBrandRateEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => LoyaltyEntity })
	loyalty!: LoyaltyEntity;

	@ManyToOne({ entity: () => BrandEntity })
	brand!: BrandEntity;

	@Property({ columnType: 'int2' })
	rate!: number;
}
