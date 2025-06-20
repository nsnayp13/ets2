import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ItTask } from './ItTask';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'mngr' })
export class ItTaskComment {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity, nullable: true })
	user?: UserEntity;

	@Property({ columnType: 'text', nullable: true })
	content?: string;

	@Property({ length: 4, nullable: true })
	dc?: Date;

	@ManyToOne({ entity: () => ItTask, nullable: true })
	task?: ItTask;
}
