import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { Department } from './Department';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'membership' })
export class UserAccessDivisionSite {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@ManyToOne({ entity: () => Department })
	division!: Department;
}
