import {
  Collection,
  Entity,
  Index,
  ManyToMany,
  ManyToOne,
  OptionalProps,
  PrimaryKey,
  Property,
  Ref,
} from '@mikro-orm/core';
import { CatalogLevel } from './CatalogLevel';
import { Customer } from './Customer';
import { Product } from './Product';
import { User } from './User';

@Entity({ schema: 'hstry' })
export class Hit {
  [OptionalProps]?: 'dc';

  @Index({ name: 'hit_idx_text_product_id' })
  @Property({ length: 300, nullable: true })
  text?: string;

  @ManyToOne({ entity: () => Product, nullable: true, index: 'hit_idx_product_id', ref: true })
  product?: Ref<Product>;

  @ManyToOne({ entity: () => Customer, nullable: false, index: 'c_id_dc_p_key1', ref: true })
  customer: Ref<Customer>;

  @Index({ name: 'hit_idx_dc1' })
  @Property({ length: 6, defaultRaw: 'now()' })
  dc!: Date;

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'inet', nullable: true })
  ip?: unknown;

  @Property({ columnType: 'int2', nullable: true })
  type?: number;

  @Property({ nullable: true, default: false })
  mobile?: boolean = false;

  @ManyToOne({ entity: () => User, nullable: true, ref: true })
  manager?: Ref<User>;

  @Property({ nullable: true })
  inStock?: boolean;

  @Property({ nullable: true })
  qtyBestOffer?: number;

  @Property({ columnType: 'numeric', nullable: true })
  priceBestOffer?: string;

  @ManyToMany({ entity: () => CatalogLevel, joinColumn: 'hit_id', inverseJoinColumn: 'catalog_level_id' })
  catalog = new Collection<CatalogLevel>(this);
}
