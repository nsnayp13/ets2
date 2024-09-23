import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class DeliveryProb {
  @PrimaryKey({ columnType: 'numeric' })
  id!: string;

  @Property({ length: 256, nullable: true })
  name?: string;
}
