import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class PriceType {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255, nullable: true })
  name?: string;
}
