import { Entity, ManyToOne, OneToOne, PrimaryKey } from '@mikro-orm/core';
import { AddressEntity } from './address.entity';
import { ClientEntity } from './client.entity';

@Entity({ schema: 'cstmr', tableName: 'company_department_address' })
export class ClientAddressEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => ClientEntity, fieldName: 'company_department_id' })
	client!: ClientEntity;

	@OneToOne({ entity: () => AddressEntity, fieldName: 'address_id' })
	address!: AddressEntity;
}
