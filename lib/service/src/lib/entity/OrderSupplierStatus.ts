import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class OrderSupplierStatus {
  @PrimaryKey()
  id!: number;

  @Property({ length: 50 })
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
