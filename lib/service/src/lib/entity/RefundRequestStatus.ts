import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class RefundRequestStatus {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;
}
