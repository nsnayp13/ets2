import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { CallProviderRepository } from './call-provider.repository';

@Entity({ schema: 'cstmr', tableName: 'call_provider', repository: () => CallProviderRepository })
export class CallProviderEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255, nullable: true })
	name: string | null;
}
