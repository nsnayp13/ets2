import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class ObjectSnapshot {
  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  userId?: number;

  @Property({ nullable: true })
  serialize?: Buffer;

  @Property({ length: 50, nullable: true })
  name?: string;

  @Property({ nullable: true, defaultRaw: 'now()' })
  dt?: Date;
}
