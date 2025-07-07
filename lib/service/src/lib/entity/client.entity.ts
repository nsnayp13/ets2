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

import { PartnerEntity } from '../department/partner.entity';
import { UserEntity } from '../user/user.entity';
import { ClientInfoEntity } from '../client/client-info.entity';
import { CallEntity } from '../call/call.entity';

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
	//
	// @ManyToOne({entity: () => CompanyStatus, defaultRaw: '1', ref: true})
	// companyStatus!
	//   :
	//   Ref<CompanyStatus>;
	//
	// @Property({columnType: 'text', nullable: true})
	// statusBrakComment ?: string;
	//
	// @Property({columnType: 'text', nullable: true})
	// description ?: string;
	//
	// @Property({columnType: 'text', nullable: true})
	// statusPredarchiveComment ?: string;
	//
	// @Property({default: false})
	// completless
	//   :
	//   boolean = false;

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
