import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { BasketEntity } from '../order/basket.entity';
import { LoyaltyProductOfferEntity } from './loyalty-product-offer.entity';

@Entity({ schema: 'public', tableName: 'loyalty_product_basket' })
export class LoyaltyProductBasketEntity {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => BasketEntity })
  basket!: BasketEntity;

  @ManyToOne({ entity: () => LoyaltyProductOfferEntity })
  loyaltyProductOffer!: LoyaltyProductOfferEntity;

  @Property({ columnType: 'numeric' })
  price!: number;

  @Property({ columnType: 'int2' })
  qty!: number;
} 