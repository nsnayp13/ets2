import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr', tableName: 'call_status' })
export class CallStatusEntity {
	@Property({ length: 100, nullable: true })
	status!: string;

	@PrimaryKey()
	id!: number;
}
