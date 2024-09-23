import {Entity, ManyToOne, OneToOne, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';
import {User} from './User';

@Entity({schema: 'cstmr'})
export class CompanyDepartmentAddReport {
  @PrimaryKey({columnType: 'int8', nullable: true})
  id!: number;

  @Property({length: 6, defaultRaw: 'now()'})
  dateCreate!: Date;

  @PrimaryKey({columnType: 'int8'})
  cityId!: number;

  @ManyToOne({entity: () => User,})
  user!: User;

  @OneToOne({entity: () => CompanyDepartment, inversedBy: 'companyDepartmentAddReport'})
  companyDepartment!: CompanyDepartment;
}
