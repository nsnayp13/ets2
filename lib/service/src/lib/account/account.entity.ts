import {
	Entity,
	PrimaryKey,
	Property,
	OneToOne,
	ManyToOne,
	OneToMany,
	Collection,
} from '@mikro-orm/core';
import { ClientAccountEntity } from '../entity/client-account.entity';
import { ClientEntity } from '../entity/client.entity';
import { DepartmentEntity } from '../department/department.entity';
import { ContractorEntity } from '../entity/contractor.entity';
import { AccountRepository } from './account.repository';
import { CompanyEntity } from '../entity/company.entity';
import { OrderEntity } from '../order/order.entity';
import { DiscountEntity } from '../testEntity/discount.entity';

@Entity({ schema: 'cstmr', tableName: 'customer', repository: () => AccountRepository })
export class AccountEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 6, nullable: true, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate?: Date = new Date();

	@Property({ length: 150, nullable: true })
	email: string | null;

	@Property({ nullable: true, fieldName: 'password' })
	password: string | null;

	@Property({ columnType: 'varchar', length: 20, nullable: true })
	phone: string | null;

	@Property({ length: 6, nullable: true, fieldName: 'verification_code' })
	verificationCode?: string | null;

	@Property({ length: 6, nullable: true, fieldName: 'verification_code_expires_at' })
	verificationCodeExpiresAt?: Date | null;

	// @Property({length: 6, nullable: true, defaultRaw: 'now()'})
	// dm?: Date;

	// @ManyToOne({entity: () => CompanyEntity, nullable: true, index: 'customer_idx', ref: true})
	// company?: Ref<CompanyEntity>;

	/**@deprecated */
	@Property({ nullable: true, fieldName: 'company_id' })
	companyId?: number | null;

	@Property({ nullable: true, fieldName: 'source_id' })
	sourceId?: number | null;

	@Property({ length: 150, nullable: true })
	name?: string;

	@Property({ length: 150, nullable: true })
	secondName?: string;

	@Property({ length: 150, nullable: true })
	lastName?: string;

	//
	// @Property({columnType: 'int8', nullable: true})
	// phone?: string;
	//
	@Property({ nullable: true, fieldName: 'max_query_count' })
	maxHitCount?: number | null;
	//
	// @Property({columnType: 'int2', nullable: true})
	// queryByDay?: number;
	//
	// @Property({length: 6, nullable: true})
	// lastQueryDt?: Date;
	//
	@ManyToOne({ entity: () => DiscountEntity, fieldName: 'discount_type', nullable: true })
	discountType?: DiscountEntity;
	//
	@Property({ nullable: true })
	active?: boolean;
	//
	// @Property({length: 100, nullable: true})
	// login?: string;
	//
	// @Property({length: 50, nullable: true})
	// password?: string;
	//
	// @Property({columnType: 'inet', nullable: true})
	// ip?: unknown;
	//
	// @Property({length: 6, nullable: true})
	// dl?: Date;
	//
	// @Property({columnType: 'date', nullable: true})
	// de?: string;
	//
	// @Property({default: false})
	// smartPrice: boolean = false;
	//
	// @ManyToOne({entity: () => City, nullable: true, ref: true})
	// city?: Ref<City>;
	//
	// @ManyToOne({entity: () => Region, nullable: true, ref: true})
	// region?: Ref<Region>;
	//
	// @Property({columnType: 'numeric', nullable: true})
	// lat?: string;
	//
	// @Property({columnType: 'numeric', nullable: true})
	// lon?: string;
	//
	// @Property({columnType: 'int8', nullable: true})
	// phoneWork?: string;
	//
	// @Property({columnType: 'text', nullable: true})
	// address?: string;
	//
	// @Property({columnType: 'json', nullable: true})
	// info?: string;
	//
	// @Property({columnType: 'numeric', nullable: true})
	// apm?: string;
	//
	// @ManyToOne({entity: () => PartnerEntity, defaultRaw: '1', index: 'customer_idx_branch', ref: true})
	// branch!: Ref<PartnerEntity>;
	//
	// @Property({nullable: true})
	// deliveryFree?: boolean;
	//
	// @Property({nullable: true})
	// df?: boolean;
	//
	// @Property({nullable: true})
	// bxId?: number;
	//
	// @Property({nullable: true})
	// visible?: boolean;
	//
	// @Property({columnType: 'int8', nullable: true})
	// bxLeadId?: string;
	//
	// @Property({nullable: true})
	// bxManagerId?: number;
	//
	// @ManyToOne({entity: () => UserEntity, nullable: true, ref: true})
	// user?: Ref<UserEntity>;
	//
	// @Property({nullable: true, default: false})
	// isPrivatePerson?: boolean = false;
	//
	// @Property({nullable: true})
	// defaultRequisiteId?: number;
	//
	// @Property({nullable: true})
	// miheevCold?: boolean;
	//
	// @Property({nullable: true})
	// utmSource?: string;
	//
	// @Property({nullable: true})
	// statusCustomerId?: number;
	//
	// @Property({length: 6, nullable: true})
	// dateAccept?: Date;
	//
	// @Property({nullable: true, default: false})
	// creditSiteEnabled?: boolean = false;
	//
	// @Property({ nullable: true, default: false })
	// minOrderLimit?: boolean = false;
	//
	@Property({ default: false })
	apiEnabled = false;
	//
	// @Property({columnType: 'int2', nullable: true, default: 50})
	// maxCatalogHit?: number = 50;
	//
	@Property({ nullable: true, default: false })
	hideCheap?: boolean = false;
	@Property({ nullable: true, default: 5000 })
	hideCheapValue?: number = 5000;

	@Property({ nullable: true, default: false, fieldName: 'only_limited_offers' })
	onlyLimitedOffers?: boolean = false;

	@Property({ default: false })
	complexEnabled = false;

	@Property({ columnType: 'jsonb', nullable: true })
	mango?: Record<string, unknown>;

	@Property({ columnType: 'jsonb', nullable: true, fieldName: 'mango_utm' })
	mangoUtm?: Record<string, unknown> | null;

	@Property({ columnType: 'jsonb', nullable: true, fieldName: 'bitrix_info' })
	bitrixInfo?: { dealId?: string; assignedById?: number | null } | null;
	//
	@Property({ fieldName: 'min_order_sum_id', nullable: true })
	minOrderSum?: number;
	//
	// @Property({default: true})
	// enabled: boolean = true;

	// Изменить на OneToOne clientAccount (pivot)
	@OneToOne(() => ClientAccountEntity, clientAccount => clientAccount.account)
	clientAccount?: ClientAccountEntity;

	// Геттер для получения клиента (теперь через OneToOne)
	get client(): ClientEntity | null {
		return this.clientAccount?.client || null;
	}

	get department(): DepartmentEntity | null {
		const client = this.client;
		if (client) {
			return client.department;
		}
		return this.branch;
	}

	get company(): CompanyEntity | null {
		const client = this.client;
		if (client) {
			return client.company;
		}
		return null;
	}

	@ManyToOne(() => DepartmentEntity, { nullable: true, fieldName: 'branch_id' })
	branch?: DepartmentEntity;

	// Контрагент по умолчанию для аккаунта
	@ManyToOne(() => ContractorEntity, { nullable: true, fieldName: 'default_requisite_id' })
	contractorDefault?: ContractorEntity;

	// Связь: заказы аккаунта
	@OneToMany(() => OrderEntity, order => order.account)
	orders = new Collection<OrderEntity>(this);
}
