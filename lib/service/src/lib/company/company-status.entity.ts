import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyStatusRepository } from './company-status.repository';

@Entity({ schema: 'cstmr', tableName: 'company_status', repository: () => CompanyStatusRepository })
export class CompanyStatusEntity {
	@PrimaryKey()
	id!: number;

	@Property({ nullable: true })
	name?: string;

	@Property({ columnType: 'int8', nullable: true, fieldName: 'bx_id' })
	bxId?: number;
}
