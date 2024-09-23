import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Ref, Unique } from '@mikro-orm/core';
import { Product } from './Product';
import { Realization } from './Realization';

@Entity({ schema: 'ordr' })
@Unique({ name: 'realization_product_idx2', properties: ['realization', 'positionNumber', 'product'] })
export class RealizationProduct {
  [OptionalProps]?: 'warehouseGoods';

  @ManyToOne({ entity: () => Product, index: 'realization_product_idx', ref: true })
  product!: Ref<Product>;

  @Property({ columnType: 'numeric' })
  qty!: string;

  @Property({ columnType: 'numeric' })
  price!: string;

  @Property({ columnType: 'numeric' })
  sum!: string;

  @ManyToOne({ entity: () => Realization, index: 'realization_product_idx1', ref: true })
  realization!: Ref<Realization>;

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ nullable: true })
  points?: number;

  @Property({ columnType: 'numeric', nullable: true })
  costSum?: string;

  @Property({ nullable: true })
  positionNumber?: number;

  @Property({ default: true })
  warehouseGoods: boolean = true;
}
