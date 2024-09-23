import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'mngr' })
export class Division {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255, nullable: true })
  name?: string;
}
