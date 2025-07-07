import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'bonus_reward_type' })
export class BonusRewardTypeEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255 })
	title!: string;
}
