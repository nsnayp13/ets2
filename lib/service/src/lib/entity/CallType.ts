import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class CallType {
  @PrimaryKey()
  id!: number;

  @Property({ length: 100, nullable: true })
  title?: string;
}
