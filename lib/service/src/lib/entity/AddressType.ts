import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class AddressType {
  @PrimaryKey()
  id!: number;

  @Property({ fieldName: 'code_1c' })
  code1c!: string;

  @Property()
  name!: string;

  @Property({ nullable: true })
  mainId?: number;
}
