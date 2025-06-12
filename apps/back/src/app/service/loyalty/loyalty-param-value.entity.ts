import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyParamEntity } from './loyalty-param.entity';

@Entity({ schema: 'public', tableName: 'loyalty_param_value' })
export class LoyaltyParamValueEntity {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => LoyaltyParamEntity })
  param!: LoyaltyParamEntity;

  @Property()
  title!: string;
} 