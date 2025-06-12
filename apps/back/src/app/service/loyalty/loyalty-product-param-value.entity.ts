import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { LoyaltyParamValueEntity } from './loyalty-param-value.entity';
import { LoyaltyProductEntity } from './loyalty-product.entity';
import { ProductEntity } from '../product/product.entity';

@Entity({ schema: 'public', tableName: 'loyalty_product_param_value' })
export class LoyaltyProductParamValueEntity {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => LoyaltyProductEntity })
  loyaltyProduct!: LoyaltyProductEntity;

  @ManyToOne({ entity: () => ProductEntity })
  product!: ProductEntity;

  @ManyToOne({ entity: () => LoyaltyParamValueEntity })
  paramValue!: LoyaltyParamValueEntity;
} 