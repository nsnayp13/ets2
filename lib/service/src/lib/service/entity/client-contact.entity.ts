import { Entity, ManyToOne, OneToOne, PrimaryKey } from '@mikro-orm/core';
import { ClientEntity } from './client.entity';
import { ContactEntity } from './contact.entity';

@Entity({ schema: 'cstmr', tableName: 'company_department_contact_person' })
export class ClientContactEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => ClientEntity, fieldName: 'company_department_id' })
	client!: ClientEntity;

	@OneToOne({
		entity: () => ContactEntity,
		inversedBy: 'clientContact',
		fieldName: 'contact_person_id',
	})
	contact!: ContactEntity;
}
