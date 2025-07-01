import { Entity, ManyToOne, OneToOne, PrimaryKey } from '@mikro-orm/core';
import { ClientEntity } from './client.entity';
import { AccountEntity } from '../account/account.entity';

@Entity({ schema: 'cstmr', tableName: 'company_department_account' })
export class ClientAccountEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => ClientEntity, nullable: false, fieldName: 'company_department_id' })
	client!: ClientEntity;

	@OneToOne({
		entity: () => AccountEntity,
		nullable: false,
		inversedBy: 'clientAccount',
		fieldName: 'account_id',
	})
	account!: AccountEntity;
}
