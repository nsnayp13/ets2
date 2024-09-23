import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'mngr' })
export class Location {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dc?: Date;

  @Property({ length: 250, nullable: true })
  name?: string;
}
