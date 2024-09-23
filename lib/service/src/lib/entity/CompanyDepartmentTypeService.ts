import { Entity, ManyToOne, PrimaryKey, Ref, Unique } from '@mikro-orm/core';
import { CompanyDepartment } from './CompanyDepartment';
import { CompanyTypeService } from './CompanyTypeService';

@Entity({ schema: 'cstmr' })
@Unique({ name: 'company_department_type_service_idx', properties: ['companyDepartment', 'companyTypeService'] })
export class CompanyDepartmentTypeService {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => CompanyDepartment, ref: true })
  companyDepartment!: Ref<CompanyDepartment>;

  @ManyToOne({ entity: () => CompanyTypeService, ref: true })
  companyTypeService!: Ref<CompanyTypeService>;
}
