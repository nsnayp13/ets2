import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'ordr' })
export class PercPosition {
  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  oem?: string;

  @Property({ nullable: true })
  qnt?: number;

  @Property({ nullable: true })
  percItemId?: number;

  @Property({ nullable: true })
  brandId?: number;

  @Property({ nullable: true })
  price?: number;

  @Property({ nullable: true })
  priceId?: number;

  @Property({ columnType: 'int8', nullable: true })
  itemId?: string;
}
