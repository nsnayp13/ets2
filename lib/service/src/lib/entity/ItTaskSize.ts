import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'mngr' })
export class ItTaskSize {
  @PrimaryKey()
  id!: number;

  @Property({ columnType: 'text', nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  caption?: string;
}
