import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class BusinessTransaction {
  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property({ fieldName: 'code_1c', length: 6 })
  code1c!: string;

  @Property({ length: 50 })
  name!: string;

  @Property({ fieldName: 'idrref_1c', columnType: 'uuid', nullable: true })
  idrref1c?: string;
}
