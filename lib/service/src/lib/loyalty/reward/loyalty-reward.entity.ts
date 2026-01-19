import { Entity, ManyToOne, OneToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyEntity } from '../loyalty.entity';
import { RealizationEntity } from '../../realization/realization.entity';
import { LoyaltyRewardRepository } from './loyalty-reward.repository';

@Entity({
	schema: 'public',
	tableName: 'loyalty_reward',
	repository: () => LoyaltyRewardRepository,
})
export class LoyaltyRewardEntity {
	[OptionalProps]?: 'available' | 'dateCreate';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => LoyaltyEntity })
	loyalty!: LoyaltyEntity;

	@Property({ columnType: 'int2' })
	value!: number;

	@Property({ nullable: true })
	description?: string;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;

	@OneToOne({ entity: () => RealizationEntity, inversedBy: 'loyaltyReward', nullable: true })
	realization?: RealizationEntity;

	@Property({ default: false })
	available = false;
}
