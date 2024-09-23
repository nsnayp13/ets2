import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class IccType {
  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property({ columnType: 'bpchar', length: 1 })
  name!: unknown;

  @Property({ nullable: true })
  description?: string;
}
