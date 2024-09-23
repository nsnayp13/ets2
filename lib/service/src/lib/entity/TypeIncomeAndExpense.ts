import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class TypeIncomeAndExpense {
  @PrimaryKey()
  idref!: Buffer;

  @Property({ length: 255 })
  name!: string;
}
