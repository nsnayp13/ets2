import { Entity, PrimaryKey, Property, Unique } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class ContractType {
  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property({ length: 50 })
  name!: string;

  @Unique({ name: 'contract_type_id_1c_key' })
  @Property({ fieldName: 'idrref_1c', columnType: 'uuid' })
  idrref1c!: string;
}
