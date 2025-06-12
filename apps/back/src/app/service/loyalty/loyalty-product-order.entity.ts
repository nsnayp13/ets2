import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyProductParamEntity } from './loyalty-product-param.entity';
import { OrderEntity } from '../order/order.entity';
import { LoyaltyEntity } from './loyalty.entity';

@Entity({ schema: 'public', tableName: 'loyalty_product_order' })
export class LoyaltyProductOrderEntity {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => LoyaltyProductParamEntity })
  loyaltyProductParam!: LoyaltyProductParamEntity;

  @ManyToOne({ entity: () => OrderEntity })
  order!: OrderEntity;

  @Property({ columnType: 'numeric' })
  price!: number;

  @ManyToOne({ entity: () => LoyaltyEntity })
  loyalty!: LoyaltyEntity;

  @Property({ length: 6, defaultRaw: 'now()' })
  dateCreate!: Date;

  @Property({ columnType: 'int2' })
  qty!: number;
} 