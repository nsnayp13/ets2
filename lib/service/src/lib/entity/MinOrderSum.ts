import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class MinOrderSum {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ nullable: true })
  value?: number;
}
