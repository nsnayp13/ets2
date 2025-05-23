import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';

import { RuleEntity } from './rule.entity';
import { RoleEntity } from './role.entity';

@Entity({ schema: 'membership', tableName: 'role_rule' })
export class RoleRuleEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => RoleEntity })
	role!: RoleEntity;

	@ManyToOne({ entity: () => RuleEntity })
	rule!: RuleEntity;

	@Property()
	read!: boolean;

	@Property()
	write!: boolean;
}
