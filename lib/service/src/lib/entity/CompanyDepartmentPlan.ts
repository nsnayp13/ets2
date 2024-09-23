import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';

@Entity({schema: 'cstmr'})
@Unique({name: 'company_department_plan_idx3', properties: ['period', 'companyDepartment']})
export class CompanyDepartmentPlan {
  [OptionalProps]?: 'supervisor';

@ManyToOne({entity: () => CompanyDepartment,, index:
  'company_department_plan_idx'
}

)
companyDepartment!
:
CompanyDepartment;

@Index({name: 'company_department_plan_idx1'})
@Property({columnType: 'date'})
period!
:
string;

@Property({columnType: 'numeric', nullable: true})
planRecommend ? : string;

@Property({columnType: 'numeric', nullable: true})
planApproved ? : string;

@Property({default: false})
supervisor
:
boolean = false;

@Property({columnType: 'numeric', nullable: true})
fact ? : string;

@PrimaryKey({columnType: 'int8'})
id!
:
string;
}
