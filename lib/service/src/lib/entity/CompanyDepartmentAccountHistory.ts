import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';
import {Customer} from './Customer';
import {User} from './User';

@Entity({schema: 'cstmr'})
export class CompanyDepartmentAccountHistory {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => CompanyDepartment,})
  companyDepartment!: CompanyDepartment;

  @ManyToOne({entity: () => Customer,})
  account!: Customer;

  @ManyToOne({entity: () => User,})
  user!: User;

  @Property({length: 6, defaultRaw: 'now()'})
  dateCreate!: Date;

  @Property({columnType: 'text', nullable: true})
  comment?: string;
}
