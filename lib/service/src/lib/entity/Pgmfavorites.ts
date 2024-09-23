import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class Pgmfavorites {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'text', nullable: true })
  favName?: string;

  @Property({ columnType: 'text', nullable: true })
  favSource?: string;

  @Property({ columnType: 'text', nullable: true })
  favPath?: string;
}
