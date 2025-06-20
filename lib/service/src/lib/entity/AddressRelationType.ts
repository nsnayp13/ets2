import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { AddressData } from './AddressData';
import { AddressType } from './AddressType';

@Entity({ schema: 'cstmr' })
// @Unique({name: 'address_relation_type_address_id_address_type_id_key', properties: ['address', 'addressType']})
export class AddressRelationType {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => AddressData })
	address!: AddressData;

	@ManyToOne({ entity: () => AddressType })
	addressType!: AddressType;
}
