import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';
import {ContactPerson} from './ContactPerson';
import {User} from './User';

@Entity({schema: 'cstmr'})
export class CompanyDepartmentContactPersonHistory {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => CompanyDepartment,})
  companyDepartment!: CompanyDepartment;

  @ManyToOne({entity: () => ContactPerson,})
  contactPerson!: ContactPerson;

  @ManyToOne({entity: () => User,})
  user!: User;

  @Property({defaultRaw: 'now()'})
  dateCreate!: Date;

  @Property({columnType: 'text', nullable: true})
  coment?: string;
}
