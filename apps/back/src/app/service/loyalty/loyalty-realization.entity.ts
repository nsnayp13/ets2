import { Entity, ManyToOne, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyProductParamEntity } from './loyalty-product-param.entity';
import { ProductEntity } from '../product/product.entity';
import { RealizationEntity } from '../realization/realization.entity';

@Entity({ schema: 'public', tableName: 'loyalty_realization' })
export class LoyaltyRealizationEntity {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @OneToOne({ entity: () => RealizationEntity })
  realization!: RealizationEntity;

  @ManyToOne({ entity: () => ProductEntity })
  product!: ProductEntity;

  @Property({ columnType: 'int2', nullable: true })
  qty?: number;
} 