import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'catalog' })
export class CatalogLevelType {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255 })
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
