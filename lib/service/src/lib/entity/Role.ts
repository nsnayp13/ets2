import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class Role {
  @PrimaryKey()
  id!: number;

  @Property({ length: 50, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property({ length: 50, nullable: true })
  title?: string;
}
