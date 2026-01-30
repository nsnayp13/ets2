import { Entity, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ClientEntity } from '../entity/client.entity';

@Entity({ schema: 'cstmr', tableName: 'company_department_info' })
export class ClientInfoEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ columnType: 'string' })
	info: string;

	@OneToOne({ entity: () => ClientEntity, fieldName: 'company_department_id' })
	client: ClientEntity;

	@Property({ columnType: 'int2' })
	percent: number;
}
