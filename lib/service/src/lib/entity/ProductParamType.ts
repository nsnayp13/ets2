import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class ProductParamType {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
