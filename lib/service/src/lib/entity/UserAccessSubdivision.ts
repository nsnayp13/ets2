import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { Partner } from './Partner';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'membership' })
@Unique({ name: 'user_access_subdivision_idx', properties: ['user', 'subdivision'] })
export class UserAccessSubdivision {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@ManyToOne({ entity: () => Partner })
	subdivision!: Partner;
}
