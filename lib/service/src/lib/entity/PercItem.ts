import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'ordr' })
export class PercItem {
  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  oem?: string;

  @Property({ nullable: true })
  qnt?: number;

  @Property({ nullable: true })
  percId?: number;

  @Property({ nullable: true })
  brandId?: number;

  @Property({ nullable: true })
  info?: string;

  @Property({ nullable: true })
  active?: boolean;
}
