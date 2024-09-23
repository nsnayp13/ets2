import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class ProductHistory {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'int8' })
  productId!: string;

  @Property({ nullable: true })
  value?: string;
}
