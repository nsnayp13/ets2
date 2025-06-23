import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Rule } from './Rule';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'membership' })
export class UserRule {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@ManyToOne({ entity: () => Rule })
	rule!: Rule;

	@Property()
	read!: boolean;

	@Property()
	write!: boolean;
}
