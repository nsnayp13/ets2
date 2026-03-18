import { Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { ClientContractorEntity } from './client-contractor.entity';
import { RealizationEntity } from '../realization/realization.entity';
import { AccountEntity } from '../account/account.entity';
import { ContractorRepository } from '../client/contractor/contractor.repository';
import { ContractorTypeEntity } from './contractor-type.entity';
import { PriceListEntity } from '../pricelist/price-list.entity';
import { StatusDebtEntity } from './status-debt.entity';

@Entity({ schema: 'cstmr', tableName: 'requisite', repository: () => ContractorRepository })
export class ContractorEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255, nullable: true })
	title?: string;

	@ManyToOne({
		entity: () => ContractorTypeEntity,
		fieldName: 'requisite_type_id',
	})
	type!: ContractorTypeEntity;
	//
	@Property({ length: 20, nullable: true })
	inn?: string;
	//
	@Property({ length: 30, nullable: true })
	kpp?: string;
	//

	/* @deprecated */
	@Property({ fieldName: 'code_1c', length: 8, nullable: true })
	code1c?: string;

	@Property({ length: 100, nullable: true, fieldName: 'idrref_1c', columnType: 'uuid' })
	uid1c: string | null;

	@Property({ length: 255, nullable: true })
	firstName?: string;

	@Property({ length: 255, nullable: true })
	secondName?: string;

	@Property({ length: 255, nullable: true })
	lastName?: string;
	//
	// /**
	//  * @deprecated
	//  */
	// @ManyToOne({
	//   entity: () => CompanyEntity, defaultRaw:
	//     '37072', index:
	//     'requisite_idx'
	// })
	// company!
	//   :
	//   CompanyEntity;
	//
	// /**
	//  * @deprecated
	//  */
	// @Property({nullable: true})
	// bxId ?: number;
	//
	// /**
	//  * @deprecated
	//  */
	// @Property({nullable: true})
	// city ?: string;
	//
	// /**
	//  * @deprecated
	//  */
	// @Property({nullable: true})
	// region ?: string;
	//
	/** Адрес (колонка address в cstmr.requisite, как в siteapi Requisite) */
	@Property({ length: 255, nullable: true })
	address?: string;
	//
	// @Property({default: false})
	// isArchivePdz
	//   :
	//   boolean = false;
	//
	// @Property({columnType: 'text', nullable: true})
	// debtComment ?: string;
	//
	// @ManyToOne({entity: () => StatusDebt, nullable: true})
	// statusDebt ?: StatusDebt;
	//
	// @Property({columnType: 'int8', nullable: true})
	// version ?: string;
	//
	@Property({ nullable: true })
	fullName?: string;

	/**@deprecated */
	@Property({ nullable: true, fieldName: 'company_id' })
	companyId?: number | null;

	/** Статус долга (связь с cstmr.status_debt) */
	@ManyToOne({
		entity: () => StatusDebtEntity,
		nullable: true,
		fieldName: 'status_debt_id',
	})
	statusDebt?: StatusDebtEntity | null;
	//
	// @Property({length: 10, nullable: true})
	// okpo ?: string;
	//
	// @Property({length: 4, nullable: true})
	// imns ?: string;
	//
	// /**
	//  * @deprecated
	//  */
	// @ManyToOne({
	//   entity: () => Requisite, nullable:
	//     true
	// })
	// main ?: Requisite;
	//
	// @Index({name: 'requisite_idx2'})
	// @Property({defaultRaw: 'now()'})
	// dm!
	//   :
	//   Date;
	//
	// @Unique({name: 'requisite_idrref_1c_key'})
	// @Property({fieldName: 'idrref_1c', columnType: 'uuid', nullable: true})
	// idrref1c ?: string;

	@OneToMany(
		() => ClientContractorEntity,
		companyDepartmentContractor => companyDepartmentContractor.contractor,
	)
	clientContractors = new Collection<ClientContractorEntity>(this);

	@OneToMany(() => RealizationEntity, realization => realization.contractor)
	realizations = new Collection<RealizationEntity>(this);

	// Аккаунты, для которых этот контрагент является контрагентом по умолчанию
	@OneToMany(() => AccountEntity, account => account.contractorDefault)
	accounts = new Collection<AccountEntity>(this);

	@OneToMany(() => PriceListEntity, priceList => priceList.contractor)
	priceLists = new Collection<PriceListEntity>(this);
}
