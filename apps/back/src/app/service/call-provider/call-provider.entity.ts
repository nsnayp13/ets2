import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr', tableName: 'call_provider' })
export class CallProviderEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255, nullable: true })
	name: string | null;
}
