import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { CatalogLevel } from './CatalogLevel';
import { Product } from './Product';

@Entity({ schema: 'catalog' })
export class CatalogProduct {
  [OptionalProps]?: 'dm' | 'isActuale';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => CatalogLevel, index: 'catalog_product_idx5' })
  catalogLevel!: CatalogLevel;

  @Property({ length: 255, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property({ length: 255, nullable: true })
  positionNumber?: string;

  @ManyToOne({ entity: () => Product, nullable: true, index: 'catalog_product_idx6' })
  product?: Product;

  @ManyToOne({ entity: () => Product, nullable: true, index: 'catalog_product_idx7' })
  originalProduct?: Product;

  @Property({ nullable: true })
  url?: string;

  @Property({ length: 255, nullable: true })
  qty?: string;

  @Property({ defaultRaw: 'now()' })
  dm!: Date;

  @Property({ default: true })
  isActuale: boolean = true;

  @Property({ length: 255, nullable: true })
  productNumber?: string;

  @Property({ length: 255, nullable: true })
  originalProductNumber?: string;

  @Property({ columnType: 'numeric', nullable: true })
  placemarkX?: string;

  @Property({ columnType: 'numeric', nullable: true })
  placemarkY?: string;

  @Property({ columnType: 'numeric', nullable: true })
  placemarkWidth?: string;

  @Property({ columnType: 'numeric', nullable: true })
  placemarkHeight?: string;
}
