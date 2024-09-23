import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class CustomerCompany {
  @PrimaryKey()
  id!: number;

  @Property({ columnType: 'int8', nullable: true })
  customerId?: string;

  @Property({ columnType: 'int8', nullable: true })
  companyId?: string;

  @Property({ fieldName: 'company_code_1c', length: 8, nullable: true })
  companyCode1c?: string;
}
