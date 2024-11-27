import {
  Collection,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  OptionalProps,
  PrimaryKey,
  Property,
  Ref,
} from '@mikro-orm/core';
import {CompanyDealPeriodicity} from './CompanyDealPeriodicity';
import {CompanyDepartment} from './CompanyDepartment';
import {CompanyStatus} from './CompanyStatus';
import {StatusDebt} from './StatusDebt';
import {UserEntity} from './UserEntity';

@Entity({schema: 'cstmr'})
export class Company {
  [OptionalProps]?: 'active' | 'companyStatus' | 'markDel' | 'potentialLocked';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property({length: 6, nullable: true, defaultRaw: 'now()'})
  dc?: Date;

  @Property({length: 6, nullable: true, defaultRaw: 'now()'})
  dm?: Date;

  @Index({name: 'company_idx1'})
  @Property({length: 250, nullable: true})
  name?: string;

  @Property({columnType: 'int8', nullable: true})
  inn?: string;

  @Property({columnType: 'int8', nullable: true})
  kpp?: string;

  @Property({nullable: true, default: 100})
  maxQueryCount?: number = 100;

  @Property({nullable: true})
  queryByDay?: number;

  @Property({length: 6, nullable: true})
  lastQueryDt?: Date;

  @Property({nullable: true})
  discountCol?: number;

  @Property({default: true})
  active: boolean = true;

  @Property({columnType: 'bpchar', length: 9, nullable: true})
  bik?: unknown;

  @Property({length: 250, nullable: true})
  bank?: string;

  @Property({length: 50, nullable: true})
  account?: string;

  @Property({nullable: true})
  bxId?: number;

  @Property({fieldName: 'code_1c', length: 8, nullable: true})
  code1c?: string;

  /** @deprecated */
  @ManyToOne({entity: () => UserEntity, nullable: true, index: 'company_idx', ref: true})
  responsible?: Ref<UserEntity>;

  @Property({default: false})
  markDel: boolean = false;

  @ManyToOne({entity: () => CompanyDealPeriodicity, nullable: true, ref: true})
  companyDealPeriodicity?: Ref<CompanyDealPeriodicity>;

  @OneToMany(() => CompanyDepartment, (companyDepartment) => companyDepartment.company)
  companyDepartment = new Collection<CompanyDepartment>(this);

  @ManyToOne({
    entity: () => CompanyStatus,


    defaultRaw: '3',
    ref: true,
  })
  companyStatus!: Ref<CompanyStatus>;

  @Property({columnType: 'text', nullable: true})
  comment?: string;

  @Property({columnType: 'text', nullable: true})
  description?: string;

  @Property({columnType: 'int8', nullable: true})
  potential?: string;

  @Property({default: false})
  potentialLocked: boolean = false;

  @Property({nullable: true})
  attrLocked?: boolean;

  @ManyToOne({
    entity: () => StatusDebt,


    nullable: true,
    ref: true,
  })
  statusDebt?: Ref<StatusDebt>;

  @Property({columnType: 'text', nullable: true})
  debtComment?: string;

  @Property({length: 2, nullable: true})
  abcString?: string;

  @Property({columnType: 'text', nullable: true})
  statusBrakComment?: string;
}
