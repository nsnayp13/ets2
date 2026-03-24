import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'information_source' })
export class InformationSourceEntity {
	@PrimaryKey({ type: 'smallint' })
	id!: number;

	@Property({ length: 255, nullable: false })
	name!: string;

	@Property({ columnType: 'text', nullable: false })
	description!: string;
}
