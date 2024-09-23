import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Partner } from './Partner';
import { Product } from './Product';

@Entity({ schema: 'prdt' })
@Unique({ name: 'souvenir_idx2', properties: ['partner', 'product'] })
export class Souvenir {
  [OptionalProps]?: 'single';

  @PrimaryKey()
  id!: number;

  @Property({ columnType: 'numeric', nullable: true })
  qty?: string;

  @ManyToOne({ entity: () => Partner, nullable: true })
  partner?: Partner;

  @Property({ nullable: true })
  minSum?: number;

  @Property({ default: false })
  single: boolean = false;

  @ManyToOne({ entity: () => Product, nullable: true, index: 'souvenir_idx1' })
  product?: Product;
}
