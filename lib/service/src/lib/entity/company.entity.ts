import {
	Collection,
	Entity,
	ManyToOne,
	OneToMany,
	OneToOne,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';

import { ClientEntity } from './client.entity';
import { LoyaltyEntity } from '../loyalty/loyalty.entity';
import { CompanyRepository } from '../company/company.repository';
import { CompanyStatusEntity } from '../company/company-status.entity';
//import {UserEntity} from "../user/user.entity";

@Entity({ schema: 'cstmr', tableName: 'company', repository: () => CompanyRepository })
export class CompanyEntity {
	@PrimaryKey()
	//({ columnType: 'int8' })
	id!: number;

	@Property({ length: 6, nullable: false, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate: Date = new Date();
	//
	// @Property({length: 6, nullable: true, defaultRaw: 'now()'})
	// dm?: Date;

	@Property({ length: 250, nullable: true })
	name?: string;

	// @Property({columnType: 'int8', nullable: true})
	// inn?: string;

	// @Property({columnType: 'int8', nullable: true})
	// kpp?: string;

	// @Property({nullable: true, default: 100})
	// maxQueryCount?: number = 100;

	// @Property({nullable: true})
	// queryByDay?: number;

	// @Property({length: 6, nullable: true})
	// lastQueryDt?: Date;

	// @Property({nullable: true})
	// discountCol?: number;

	@Property({ default: true })
	active = true;

	// @Property({columnType: 'bpchar', length: 9, nullable: true})
	// bik?: unknown;

	// @Property({length: 250, nullable: true})
	// bank?: string;

	// @Property({length: 50, nullable: true})
	// account?: string;

	// @Property({nullable: true})
	// bxId?: number;

	@Property({ fieldName: 'code_1c', length: 8, nullable: true })
	code1c?: string;

	/** @deprecated */
	// @ManyToOne({entity: () => UserEntity})
	// responsible: UserEntity;

	// @Property({default: false})
	// markDel: boolean = false;

	// @ManyToOne({entity: () => CompanyDealPeriodicity, nullable: true, ref: true})
	// companyDealPeriodicity?: Ref<CompanyDealPeriodicity>;

	@OneToMany(() => ClientEntity, companyDepartment => companyDepartment.company)
	client = new Collection<ClientEntity>(this);

	@OneToOne(() => LoyaltyEntity, loyalty => loyalty.company, { nullable: true })
	loyalty?: LoyaltyEntity;

	/**@deprecated */
	@ManyToOne({
		entity: () => CompanyStatusEntity,
		nullable: true,
		fieldName: 'company_status_id',
	})
	status?: CompanyStatusEntity;

	// @Property({columnType: 'text', nullable: true})
	// comment?: string;
	//
	// @Property({columnType: 'text', nullable: true})
	// description?: string;
	//
	// @Property({columnType: 'int8', nullable: true})
	// potential?: string;
	//
	// @Property({default: false})
	// potentialLocked: boolean = false;
	//
	// @Property({nullable: true})
	// attrLocked?: boolean;

	// @ManyToOne({
	//   entity: () => StatusDebt,
	//
	//
	//   nullable: true,
	//   ref: true,
	// })
	// statusDebt?: Ref<StatusDebt>;

	// @Property({columnType: 'text', nullable: true})
	// debtComment?: string;
	//
	// @Property({length: 2, nullable: true})
	// abcString?: string;
	//
	// @Property({columnType: 'text', nullable: true})
	// statusBrakComment?: string;
}
