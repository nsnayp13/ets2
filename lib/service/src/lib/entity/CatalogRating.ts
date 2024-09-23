import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class CatalogRating {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => CatalogRating, nullable: true, index: 'catalog_rating_idx' })
  parent?: CatalogRating;

  @Property({ nullable: true })
  name?: string;

  @Property({ nullable: true })
  detailCount?: number;

  @Property({ nullable: true })
  detailHitCount?: number;

  @Property({ nullable: true })
  hit?: number;

  @Property({ columnType: 'numeric', nullable: true })
  rating?: string;
}
