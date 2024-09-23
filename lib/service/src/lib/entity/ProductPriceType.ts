import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class ProductPriceType {
  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property()
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
