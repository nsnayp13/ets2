import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Meeting } from './Meeting';

@Entity({ schema: 'cstmr' })
export class MeetingFile {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Meeting })
	meeting!: Meeting;

	@Property()
	name!: string;

	@Property()
	path!: string;

	@Property({ length: 6 })
	dateCreate!: Date;
}
