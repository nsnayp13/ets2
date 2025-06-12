import { Entity, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { PartnerEntity } from '../department/partner.entity';
import { ProductEntity } from '../product/product.entity';

@Entity({ schema: 'public', tableName: 'loyalty_product_offer' })
@Unique({ name: 'loyalty_product_offer_idx', properties: ['department', 'product'] })
export class LoyaltyProductOfferEntity {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => ProductEntity })
  product!: ProductEntity;

  @ManyToOne({ entity: () => PartnerEntity })
  department!: PartnerEntity;

  @Property({ columnType: 'int2' })
  qty!: number;

  @Property({ columnType: 'int2' })
  qtyReserve!: number;

  @Property({ columnType: 'int2' })
  qtyReserveTransit!: number;

  @Property({ columnType: 'int2' })
  qtyTransit!: number;
} 