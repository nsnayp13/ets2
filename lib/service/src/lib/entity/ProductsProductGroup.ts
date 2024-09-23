import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class ProductsProductGroup {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'int8', nullable: true })
  groupAnalogId?: string;

  @Property({ columnType: 'int8', nullable: true })
  productGroupId?: string;

  @Property({ columnType: 'int8', nullable: true })
  productId?: string;
}
