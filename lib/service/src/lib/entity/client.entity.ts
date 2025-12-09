import {
	Collection,
	Entity,
	ManyToOne,
	OneToMany,
	OneToOne,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';
import { CompanyEntity } from './company.entity';
import { ClientAccountEntity } from './client-account.entity';
import { ClientContactEntity } from './client-contact.entity';
import { ClientContractorEntity } from './client-contractor.entity';

import { DepartmentEntity } from '../department/department.entity';
import { UserEntity } from '../user/user.entity';
import { ClientInfoEntity } from '../client/client-info.entity';
import { CallEntity } from '../call/call.entity';
import { AccountEntity } from '../account/account.entity';
import { ClientRepository } from '../client/client.repository';
import { ClientTypeServiceEntity } from '../client/client-type-service.entity';

@Entity({ schema: 'cstmr', tableName: 'company_department', repository: () => ClientRepository })
export class ClientEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => CompanyEntity, nullable: false })
	company!: CompanyEntity;

	@ManyToOne({ entity: () => DepartmentEntity, nullable: false })
	department!: DepartmentEntity;

	@ManyToOne({ entity: () => UserEntity, nullable: false })
	responsible!: UserEntity;

	@OneToOne({ entity: () => ClientInfoEntity, mappedBy: 'client' })
	info: ClientInfoEntity;

	@Property({ columnType: 'int8', nullable: true })
	potential: number | null;

	@Property({ columnType: 'jsonb', nullable: true })
	bitrix: { dealId: string; stage: string } | null;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		onCreate: () => new Date(),
	})
	createdAt: Date = new Date();

	// Оставить OneToMany clientAccounts
	@OneToMany(() => ClientAccountEntity, clientAccount => clientAccount.client)
	clientAccounts = new Collection<ClientAccountEntity>(this);

	// Геттер для получения аккаунтов
	get accounts(): AccountEntity[] {
		return this.clientAccounts.isInitialized()
			? this.clientAccounts.getItems().map(ca => ca.account)
			: [];
	}

	// Оставляем старую связь для обратной совместимости
	// @OneToMany(
	//   () => ClientAccountEntity,
	//   companyDepartmentAccount => companyDepartmentAccount.client,
	// )
	// clientAccounts = new Collection<ClientAccountEntity>(this);

	@OneToMany(() => ClientTypeServiceEntity, serviceTypes => serviceTypes.client)
	clientTypeServices = new Collection<ClientTypeServiceEntity>(this);

	@OneToMany(
		() => ClientContractorEntity,
		CompanyDepartmentContractor => CompanyDepartmentContractor.client,
	)
	clientContractors = new Collection<ClientContractorEntity>(this);

	@OneToMany(
		() => ClientContactEntity,
		companyDepartmentContact => companyDepartmentContact.client,
	)
	clientContacts = new Collection<ClientContactEntity>(this);

	@OneToMany(() => CallEntity, entity => entity.client)
	calls = new Collection<CallEntity>(this);

	// @OneToMany(() => CompanyDepartmentStatDay, (stat) => stat.companyDepartment)
	// stats = new Collection<CompanyDepartmentStatDay>(this);
	//
	// @OneToOne({
	//   entity: () => ChallengeTravelParticipant,
	//
	//
	//   mappedBy: 'companyDepartment',
	// })
	// challengeTravelParticipant!
	//   :
	//   ChallengeTravelParticipant;
	//
	// @OneToOne({
	//   entity: () => CompanyDepartmentAddReport,
	//
	//
	//   mappedBy: 'companyDepartment',
	// })
	// companyDepartmentAddReport!
	//   :
	//   CompanyDepartmentAddReport;
}
