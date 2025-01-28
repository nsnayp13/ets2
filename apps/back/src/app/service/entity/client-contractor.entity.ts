import { Entity, ManyToOne, PrimaryKey, Ref, Unique } from '@mikro-orm/core';
import { ClientEntity } from './client.entity';
import { ContractorEntity } from './contractor.entity';

@Entity({ schema: 'cstmr', tableName: 'company_department_contractor' })
export class ClientContractorEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => ClientEntity, fieldName: 'company_department_id' })
	client!: ClientEntity;

	@ManyToOne({ entity: () => ContractorEntity, fieldName: 'contractor_id' })
	contractor!: ContractorEntity;
}
