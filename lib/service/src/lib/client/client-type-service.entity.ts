import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { ClientEntity } from '../entity/client.entity';
import { TypeServiceEntity } from './type-service.entity';

@Entity({ schema: 'cstmr', tableName: 'company_department_type_service' })
export class ClientTypeServiceEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => ClientEntity, fieldName: 'company_department_id' })
	client!: ClientEntity;

	@ManyToOne({ entity: () => TypeServiceEntity, fieldName: 'company_type_service_id' })
	typeService!: TypeServiceEntity;
}
