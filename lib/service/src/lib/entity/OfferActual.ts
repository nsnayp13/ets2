import { Entity, Index, PrimaryKey, Property, Unique } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
@Index({ name: 'offer_new_actual_product_idx', properties: ['productId', 'isActual'] })
@Unique({ name: 'offer_new_product_id_price_id_key', properties: ['productId', 'priceId'] })
export class OfferActual {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dc?: Date;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dm?: Date;

  @Property({ columnType: 'int8' })
  productId!: string;

  @Property({ columnType: 'int8' })
  priceId!: string;

  @Property({ columnType: 'numeric', nullable: true })
  cost?: string;

  @Property({ columnType: 'numeric', nullable: true })
  price?: string;

  @Property({ nullable: true })
  rest?: number;

  @Property({ nullable: true, default: true })
  isActual?: boolean = true;

  @Property({ length: 255, nullable: true })
  name?: string;

  @Property({ columnType: 'numeric', nullable: true })
  weight?: string;

  @Property({ columnType: 'numeric', nullable: true })
  costR?: string;
}
