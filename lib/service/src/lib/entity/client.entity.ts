import {
	Collection,
	Entity,
	ManyToOne,
	OneToMany,
	OneToOne,
	PrimaryKey,
	Property,
	ManyToMany,
} from '@mikro-orm/core';
import { CompanyEntity } from './company.entity';
import { ClientAccountEntity } from './client-account.entity';
import { ClientContactEntity } from './client-contact.entity';
import { ClientContractorEntity } from './client-contractor.entity';

import { PartnerEntity } from '../department/partner.entity';
import { UserEntity } from '../user/user.entity';
import { ClientInfoEntity } from '../client/client-info.entity';
import { CallEntity } from '../call/call.entity';
import { AccountEntity } from '../account/account.entity';

@Entity({ schema: 'cstmr', tableName: 'company_department' })
export class ClientEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => CompanyEntity, nullable: false })
	company!: CompanyEntity;

	@ManyToOne({ entity: () => PartnerEntity, nullable: false })
	department!: PartnerEntity;

	@ManyToOne({ entity: () => UserEntity, nullable: false })
	responsible!: UserEntity;

	@OneToOne({ entity: () => ClientInfoEntity, mappedBy: 'client' })
	info: ClientInfoEntity;

	@Property({ columnType: 'int8', nullable: true })
	potential: number | null;

	// Прямая связь ManyToMany с аккаунтами через pivot-таблицу
	@ManyToMany({
		entity: () => AccountEntity,
		pivotTable: 'cstmr.company_department_account',
		pivotEntity: () => ClientAccountEntity,
		joinColumn: 'company_department_id',
		inverseJoinColumn: 'account_id',
		inversedBy: 'clients',
	})
	accounts = new Collection<AccountEntity>(this);

	// Оставляем старую связь для обратной совместимости
	@OneToMany(
		() => ClientAccountEntity,
		companyDepartmentAccount => companyDepartmentAccount.client,
	)
	clientAccounts = new Collection<ClientAccountEntity>(this);

	// @OneToMany(() => CompanyDepartmentTypeService, (serviceTypes) => serviceTypes.companyDepartment)
	// serviceTypes = new Collection<CompanyDepartmentTypeService>(this);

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
