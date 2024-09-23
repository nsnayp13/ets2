import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class Status {
  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  name?: string;
}
