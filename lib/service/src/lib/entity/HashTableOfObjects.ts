import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class HashTableOfObjects {
  @PrimaryKey()
  hash!: Buffer;

  @Property()
  value!: Buffer;
}
