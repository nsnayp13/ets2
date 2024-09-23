import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class StatusDebt {
  @PrimaryKey()
  id!: number;

  @Property({ length: 50, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
