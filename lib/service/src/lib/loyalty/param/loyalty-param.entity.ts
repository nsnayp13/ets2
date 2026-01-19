import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyParamRepository } from './loyalty-param.repository';

@Entity({ schema: 'public', tableName: 'loyalty_param', repository: () => LoyaltyParamRepository })
export class LoyaltyParamEntity {
	@PrimaryKey()
	id!: number;

	@Property()
	title!: string;
}
