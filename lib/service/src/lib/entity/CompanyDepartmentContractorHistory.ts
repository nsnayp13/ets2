import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';
import {Requisite} from './Requisite';
import {UserEntity} from './UserEntity';

@Entity({schema: 'cstmr'})
export class CompanyDepartmentContractorHistory {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({
    entity: () => CompanyDepartment,


    index: 'company_department_contractor_history_idx',
  })
  companyDepartment!: CompanyDepartment;

  @ManyToOne({entity: () => Requisite,})
  contractor!: Requisite;

  @ManyToOne({entity: () => UserEntity,})
  user!: UserEntity;

  @Index({name: 'company_department_contractor_history_idx1'})
  @Property({defaultRaw: 'now()'})
  dateCreate!: Date;

  @Property({columnType: 'text', nullable: true})
  coment?: string;
}
