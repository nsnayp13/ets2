import {
  Collection,
  Entity,
  ManyToOne,
  OneToMany,
  OneToOne,
  OptionalProps,
  PrimaryKey,
  Property,
  Ref,
  Unique,
} from '@mikro-orm/core';
import {Company} from './Company';
import {CompanyDepartmentAccount} from './CompanyDepartmentAccount';
import {CompanyDepartmentContactPerson} from './CompanyDepartmentContactPerson';
import {CompanyDepartmentContractor} from './CompanyDepartmentContractor';
import {CompanyDepartmentStatDay} from './CompanyDepartmentStatDay';
import {CompanyDepartmentTypeService} from './CompanyDepartmentTypeService';
import {CompanyStatus} from './CompanyStatus';
import {Partner} from './Partner';
import {UserEntity} from './UserEntity';
import {ChallengeTravelParticipant} from './ChallengeTravelParticipant';
import {CompanyDepartmentAddReport} from './CompanyDepartmentAddReport';

@Entity({schema: 'cstmr'})

export class CompanyDepartment {
  [OptionalProps]?: 'companyStatus' | 'completless';

  @ManyToOne({
    entity: () => Company,


    index: 'comDepCompanyIdx',
    ref: true,
  })
  company!: Ref<Company>;

  @ManyToOne({
    entity: () => Partner,

    index: 'company_department_idx',
    ref: true,
  })
  department!: Ref<Partner>;

  @ManyToOne({
      entity: () => UserEntity, nullable:
        true
      ,
      ref: true
    }
  )
  responsible ?: Ref<UserEntity>;

  @PrimaryKey({columnType: 'int8'})
  id!
    :
    string;

  @Property({columnType: 'int8', nullable: true})
  potential ?: number;

  @ManyToOne({entity: () => CompanyStatus, defaultRaw: '1', ref: true})
  companyStatus!
    :
    Ref<CompanyStatus>;

  @Property({columnType: 'text', nullable: true})
  statusBrakComment ?: string;

  @Property({columnType: 'text', nullable: true})
  description ?: string;

  @Property({columnType: 'text', nullable: true})
  statusPredarchiveComment ?: string;

  @Property({default: false})
  completless
    :
    boolean = false;

  @OneToMany(() => CompanyDepartmentAccount, (companyDepartmentAccount) => companyDepartmentAccount.companyDepartment)
  companyDepartmentAccounts = new Collection<CompanyDepartmentAccount>(this);

  @OneToMany(() => CompanyDepartmentTypeService, (serviceTypes) => serviceTypes.companyDepartment)
  serviceTypes = new Collection<CompanyDepartmentTypeService>(this);

  @OneToMany(
    () => CompanyDepartmentContractor,
    (CompanyDepartmentContractor) => CompanyDepartmentContractor.companyDepartment,
  )
  companyDepartmentContractors = new Collection<CompanyDepartmentContractor>(this);

  @OneToMany(
    () => CompanyDepartmentContactPerson,
    (companyDepartmentContact) => companyDepartmentContact.companyDepartment,
  )
  companyDepartmentContacts = new Collection<CompanyDepartmentContactPerson>(this);

  @OneToMany(() => CompanyDepartmentStatDay, (stat) => stat.companyDepartment)
  stats = new Collection<CompanyDepartmentStatDay>(this);

  @OneToOne({
    entity: () => ChallengeTravelParticipant,


    mappedBy: 'companyDepartment',
  })
  challengeTravelParticipant!
    :
    ChallengeTravelParticipant;

  @OneToOne({
    entity: () => CompanyDepartmentAddReport,


    mappedBy: 'companyDepartment',
  })
  companyDepartmentAddReport!
    :
    CompanyDepartmentAddReport;
}
