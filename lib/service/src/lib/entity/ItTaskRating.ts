import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ItTask } from './ItTask';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'mngr' })
export class ItTaskRating {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => UserEntity, nullable: true })
	user?: UserEntity;

	@Property({ nullable: true })
	rating?: number;

	@ManyToOne({ entity: () => ItTask, nullable: true })
	task?: ItTask;
}
