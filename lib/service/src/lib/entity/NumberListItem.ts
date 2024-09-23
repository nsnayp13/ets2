import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'ordr' })
export class NumberListItem {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'int8' })
  numberListId!: string;

  @Property({ columnType: 'int8', nullable: true })
  productId?: string;

  @Property({ columnType: 'float8', nullable: true })
  qtySource?: string;

  @Property({ length: 150, nullable: true })
  oemSource?: string;

  @Property({ length: 150, nullable: true })
  brandSource?: string;
}
