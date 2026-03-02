import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'dash_pdz_status' })
export class DashPdzStatusEntity {
	@PrimaryKey({ columnType: 'int2' })
	id!: number;

	@Property({ columnType: 'varchar' })
	name!: string;
}
