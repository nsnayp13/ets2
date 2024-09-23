import {Entity, ManyToOne, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {CompanyDepartment} from './CompanyDepartment';
import {ContractMutualSettlement} from './ContractMutualSettlement';
import {Customer} from './Customer';

@Entity({schema: 'cstmr'})
export class CompanyDepartmentAct {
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

  @ManyToOne({
    entity: () => Customer, ref:
      true
  })
  customer!
    :
    Ref<Customer>;

  @ManyToOne({
    entity: () => ContractMutualSettlement, ref:
      true
  })
  contractMutualSettlement!
    :
    Ref<ContractMutualSettlement>;

// @Property({ columnType: 'int8' })
// contractMutualSettlementId!: string;

  @Property({nullable: true})
  filepath ?: string;

  @Property({columnType: 'date'})
  dateCreate!
    :
    Date;

  @Property({columnType: 'date'})
  beginDate!
    :
    Date;

  @Property({columnType: 'date'})
  endDate!
    :
    Date;
}
