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
import { CompanyStatusEntity } from '../company/company-status.entity';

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

	@ManyToOne({
		entity: () => CompanyStatusEntity,
		nullable: true,
		fieldName: 'company_status_id',
	})
	status?: CompanyStatusEntity;

	@OneToOne({ entity: () => ClientInfoEntity, mappedBy: 'client' })
	info: ClientInfoEntity;

	@Property({ columnType: 'int8', nullable: true })
	potential: number | null;

	@Property({ columnType: 'text', nullable: true, fieldName: 'status_brak_comment' })
	statusBrakComment?: string | null;

	@Property({ columnType: 'boolean', nullable: false, default: false })
	completless = false;

	@Property({ columnType: 'text', nullable: true })
	description?: string | null;

	@Property({ columnType: 'jsonb', nullable: true })
	bitrix: {
		/** ID сделки в Bitrix */
		dealId: string;
		/** ID воронки сделки (CATEGORY_ID) */
		categoryId?: number | null;
		/** Подразделение (UF_CRM_1766050478446) */
		departmentValue?: number | null;
		/** Ответственный (ASSIGNED_BY_ID) */
		assignedById?: number | null;
		/** Тип клиента (UF_CRM_1766044137527) */
		clientTypeValue?: number | null;
		/** Потенциал (UF_CRM_1765267879936) */
		potential?: number | null;
		/** Месяцев с продажами (UF_CRM_1765266809503) */
		monthsWithSales?: number | null;
		/** Сумма продаж в текущем месяце (OPPORTUNITY) */
		opportunity?: number | null;
		/** Количество месяцев ответственности менеджера (UF_CRM_1768397406921) */
		responsibleMonths?: number | null;
		/** Дата последнего успешного звонка (UF_CRM_1768824090700) */
		lastSuccessfulCallDate?: string | null;
		/** Количество месяцев без покупок с момента назначения ответственного (UF_CRM_1769434491152) */
		monthsWithoutPurchaseSinceResponsible?: number | null;
		/** Количество месяцев без покупок (не отправляется в Bitrix, только для БД) */
		monthsWithoutPurchase?: number | null;
		/** Этап сделки (STAGE_ID) */
		stageId?: string | null;
		/** ID воронки сделки (CATEGORY_ID), формат: "16|12" для отслеживания изменений */
		dealTypeId?: string | null;

		/**
		 * legacy поле (раньше хранили stage)
		 * Оставляем для обратной совместимости чтения старых записей.
		 */
		stage?: string | null;
	} | null;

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
