import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';

import { UserEntity } from './user.entity';

@Entity({ schema: 'mngr', tableName: 'user_tg' })
export class UserTgEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity, nullable: false })
	user: UserEntity;

	@Property({ nullable: true })
	tgid?: string | null;

	@Property({ nullable: true })
	token?: string | null;
}
