import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class CrossStatus {
  @PrimaryKey()
  id!: number;

  @Property({ length: 100, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
