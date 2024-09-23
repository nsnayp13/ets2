import { Entity, PrimaryKey, Property, Unique } from '@mikro-orm/core';

@Entity({ schema: 'ordr' })
export class Opponent {
  @PrimaryKey()
  id!: number;

  @Unique({ name: 'opponent_name_key' })
  @Property({ length: 150 })
  name!: string;

  @Property({ length: 150, nullable: true })
  webSite?: string;
}
