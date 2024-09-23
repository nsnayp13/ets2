import {Entity, ManyToOne, OneToOne, PrimaryKey, Ref, Unique} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';
import {Customer} from './Customer';

@Entity({schema: 'cstmr'})
@Unique({
  name: 'company_department_account_company_department_id_account_id_key',
  properties: ['companyDepartment', 'account'],
})
export class CompanyDepartmentAccount {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({
      entity: () => CompanyDepartment, ref:
        true
    }
  )
  companyDepartment!
    :
    Ref<CompanyDepartment>;

  @OneToOne({entity: () => Customer, ref: true, inversedBy: 'companyDepartmentAccount'})
  account!
    :
    Ref<Customer>;
}
