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
  Unique,
} from '@mikro-orm/core';
import {Company} from './Company';
import {CompanyDepartmentContractor} from './CompanyDepartmentContractor';
import {Realization} from './Realization';
import {RequisiteType} from './RequisiteType';
import {StatusDebt} from './StatusDebt';

@Entity({schema: 'cstmr'})
export class Requisite {
  [OptionalProps]?: 'company' | 'dm' | 'isArchivePdz';

  @PrimaryKey()
  id!: number;

  @Property({length: 255, nullable: true})
  title?: string;

  @ManyToOne({
      entity: () => RequisiteType, index: 'requisite_idx1', ref: true
    }
  )
  requisiteType!
    :
    Ref<RequisiteType>;

  @Property({length: 20, nullable: true})
  inn ?: string;

  @Property({length: 30, nullable: true})
  kpp ?: string;

  @Unique({name: 'requisite_idx_code_1c'})
  @Property({fieldName: 'code_1c', columnType: 'bpchar', length: 8})
  code1c!
    :
    unknown;

  @Property({length: 255, nullable: true})
  firstName ?: string;

  @Property({length: 255, nullable: true})
  secondName ?: string;

  @Property({length: 255, nullable: true})
  lastName ?: string;

  /**
   * @deprecated
   */
  @ManyToOne({
    entity: () => Company, defaultRaw:
      '37072', index:
      'requisite_idx'
  })
  company!
    :
    Company;

  /**
   * @deprecated
   */
  @Property({nullable: true})
  bxId ?: number;

  /**
   * @deprecated
   */
  @Property({nullable: true})
  city ?: string;

  /**
   * @deprecated
   */
  @Property({nullable: true})
  region ?: string;

  /**
   * @deprecated
   */
  @Property({nullable: true})
  address ?: string;

  @Property({default: false})
  isArchivePdz
    :
    boolean = false;

  @Property({columnType: 'text', nullable: true})
  debtComment ?: string;

  @ManyToOne({entity: () => StatusDebt, nullable: true})
  statusDebt ?: StatusDebt;

  @Property({columnType: 'int8', nullable: true})
  version ?: string;

  @Property({nullable: true})
  fullName ?: string;

  @Property({length: 10, nullable: true})
  okpo ?: string;

  @Property({length: 4, nullable: true})
  imns ?: string;

  /**
   * @deprecated
   */
  @ManyToOne({
    entity: () => Requisite, nullable:
      true
  })
  main ?: Requisite;

  @Index({name: 'requisite_idx2'})
  @Property({defaultRaw: 'now()'})
  dm!
    :
    Date;

  @Unique({name: 'requisite_idrref_1c_key'})
  @Property({fieldName: 'idrref_1c', columnType: 'uuid', nullable: true})
  idrref1c ?: string;

  @OneToMany(() => CompanyDepartmentContractor, (companyDepartmentContractor) => companyDepartmentContractor.contractor)
  comDepContractors = new Collection<CompanyDepartmentContractor>(this);

  @OneToMany(() => Realization, (realization) => realization.contractor)
  realizations = new Collection<Realization>(this);
}
