import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyParam } from './LoyaltyParam';

@Entity()
export class LoyaltyParamValue {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => LoyaltyParam })
	param!: LoyaltyParam;

	@Property()
	title!: string;
}
