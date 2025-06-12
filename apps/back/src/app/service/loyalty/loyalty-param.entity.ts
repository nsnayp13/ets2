import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'loyalty_param' })
export class LoyaltyParamEntity {
  @PrimaryKey()
  id!: number;

  @Property()
  title!: string;
} 