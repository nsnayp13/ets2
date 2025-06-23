import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Poll } from './Poll';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'mngr' })
export class PollUser {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ nullable: true })
	rating?: number;

	@Property({ columnType: 'text', nullable: true })
	pros?: string;

	@Property({ columnType: 'text', nullable: true })
	cons?: string;

	@ManyToOne({ entity: () => Poll, nullable: true, index: 'fki_poll_user_fk_poll' })
	poll?: Poll;
}
