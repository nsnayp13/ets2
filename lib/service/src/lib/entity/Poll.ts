import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'mngr' })
export class Poll {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity, nullable: true, index: 'fki_poll_fk_user' })
	user?: UserEntity;

	@Property({ length: 6, nullable: true, defaultRaw: 'now()' })
	dc?: Date;
}
