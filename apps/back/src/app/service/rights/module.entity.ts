import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'membership', tableName: 'module' })
export class ModuleEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 50 })
	name!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;
}
