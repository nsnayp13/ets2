import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class LoyaltyParam {
  @PrimaryKey()
  id!: number;

  @Property()
  title!: string;
}
