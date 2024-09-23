import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class Link {
  @PrimaryKey()
  @Property()
  id!: number;

  @Property({ length: 255 })
  brand!: string;

  @Property({ length: 255 })
  num!: string;

  @Property({ length: 1000, nullable: true })
  link?: string;

  @Property({ nullable: true })
  allNumId?: number;
}
