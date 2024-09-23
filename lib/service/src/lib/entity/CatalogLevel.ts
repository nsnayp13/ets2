import { Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { CatalogLevelType } from './CatalogLevelType';
import { Product } from './Product';

@Entity({ schema: 'catalog' })
export class CatalogLevel {
  [OptionalProps]?: 'dm' | 'isActive';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => CatalogLevel, nullable: true, index: 'catalog_level_idx2' })
  parent?: CatalogLevel;

  @Index({ name: 'catalog_level_idx4' })
  @Property({ length: 255, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property({ nullable: true })
  url?: string;

  @Property({ defaultRaw: 'now()' })
  dm!: Date;

  @ManyToOne({ entity: () => CatalogLevel, index: 'catalog_level_idx7' })
  top!: CatalogLevel;

  @ManyToOne({ entity: () => CatalogLevelType, nullable: true, index: 'catalog_level_idx3' })
  catalogLevelType?: CatalogLevelType;

  @Property({ nullable: true })
  imagePath?: string;

  @ManyToOne({ entity: () => Product, nullable: true, index: 'catalog_level_idx5' })
  product?: Product;

  @Property({ length: 255, nullable: true })
  productNumber?: string;

  @ManyToOne({ entity: () => Product, nullable: true, index: 'catalog_level_idx8' })
  originalProduct?: Product;

  @Property({ length: 255, nullable: true })
  originalProductNumber?: string;

  @Index({ name: 'catalog_level_idx6' })
  @Property({ default: false })
  isActive: boolean = false;

  @Index({ name: 'catalog_level_idx' })
  @Property({ columnType: 'ltree', nullable: true })
  lvl?: unknown;
}
