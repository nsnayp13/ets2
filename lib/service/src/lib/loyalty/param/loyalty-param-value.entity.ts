import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyParamEntity } from './loyalty-param.entity';
import { LoyaltyParamValueRepository } from './loyalty-param-value.repository';

@Entity({
	schema: 'public',
	tableName: 'loyalty_param_value',
	repository: () => LoyaltyParamValueRepository,
})
export class LoyaltyParamValueEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => LoyaltyParamEntity })
	param!: LoyaltyParamEntity;

	@Property()
	title!: string;
}
