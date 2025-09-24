import { Entity, PrimaryKey } from '@mikro-orm/core';

@Entity({ schema: 'cstmr', tableName: 'requisite_type' })
export class ContractorTypeEntity {
	@PrimaryKey()
	id!: number;
}
