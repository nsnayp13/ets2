import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'ordr' })
export class Percentage {
  @Property({ length: 255, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  query?: string;

  @PrimaryKey()
  id!: number;

  @Property({ columnType: 'int8', nullable: true })
  customerId?: string;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dc?: Date;

  @Property({ nullable: true })
  basketId?: number;

  @Property({ nullable: true })
  itemRows?: string;
}
