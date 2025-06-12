import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyProductEntity } from './loyalty-product.entity';

@Entity({ schema: 'public', tableName: 'loyalty_product_images' })
export class LoyaltyProductImagesEntity {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => LoyaltyProductEntity })
  loyaltyProduct!: LoyaltyProductEntity;

  @Property()
  name!: string;

  @Property()
  path!: string;
} 