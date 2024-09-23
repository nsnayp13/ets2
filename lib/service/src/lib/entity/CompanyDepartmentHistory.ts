import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';
import {User} from './User';

@Entity({schema: 'cstmr'})
export class CompanyDepartmentHistory {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({
    entity: () => CompanyDepartment,


    index: 'company_department_history_idx',
  })
  companyDepartment!: CompanyDepartment;

  @ManyToOne({
    entity: () => User,


    index: 'company_department_history_idx2',
  })
  responsible!: User;

  @ManyToOne({entity: () => User,})
  user!: User;

  @Index({name: 'company_department_history_idx1'})
  @Property({length: 6, defaultRaw: 'now()'})
  dateCreate!: Date;

  @Property({columnType: 'text', nullable: true})
  comment?: string;
}
