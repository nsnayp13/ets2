import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { BonusPerson } from './BonusPerson';
import { BonusRewardType } from './BonusRewardType';
import { UserEntity } from './UserEntity';

@Entity()
export class BonusPersonReward {
	[OptionalProps]?: 'dateCreate';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => BonusPerson, ref: true })
	bonusPerson!: Ref<BonusPerson>;

	@Property()
	value!: number;

	@ManyToOne({ entity: () => BonusRewardType, ref: true })
	type!: Ref<BonusRewardType>;

	@Property({ columnType: 'text' })
	title!: string;

	@ManyToOne({ entity: () => UserEntity, nullable: true, ref: true })
	user?: Ref<UserEntity>;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;

	@Property({ columnType: 'text', nullable: true })
	description?: string;
}
