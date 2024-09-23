import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class Holiday {
  @PrimaryKey({ columnType: 'date' })
  date!: string;

  @Property({ length: 255, nullable: true })
  name?: string;
}
