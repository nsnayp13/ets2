import { Entity, ManyToOne, OneToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { BonusPersonEntity } from './bonus-person.entity';
import { UserEntity } from '../user/user.entity';
import { BonusRewardTypeEntity } from './bonus-reward-type.entity';
import { RealizationEntity } from '../realization/realization.entity';

@Entity({ schema: 'public', tableName: 'bonus_person_reward' })
export class BonusPersonRewardEntity {
	[OptionalProps]?: 'dateCreate';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => BonusPersonEntity, fieldName: 'bonus_person_id' })
	bonusPerson!: BonusPersonEntity;

	@Property()
	value!: number;

	@ManyToOne({ entity: () => BonusRewardTypeEntity, fieldName: 'type_id' })
	type!: BonusRewardTypeEntity;

	@Property({ columnType: 'text' })
	title!: string;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'user_id' })
	user?: UserEntity;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateCreate!: Date;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@OneToOne({ entity: () => RealizationEntity, inversedBy: 'bonusPersonReward', nullable: true })
	realization?: RealizationEntity;
}
