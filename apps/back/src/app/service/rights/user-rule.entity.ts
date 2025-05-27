import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { RuleEntity } from './rule.entity';
import { UserEntity } from '../user/user.entity';

@Entity({ schema: 'membership', tableName: 'user_rule' })
export class UserRuleEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@ManyToOne({ entity: () => RuleEntity })
	rule!: RuleEntity;

	@Property()
	read!: boolean;

	@Property()
	write!: boolean;
}
