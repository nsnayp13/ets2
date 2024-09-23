import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class RefundRequestReason {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;
}
