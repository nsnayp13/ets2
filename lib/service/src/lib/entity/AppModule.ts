import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class AppModule {
  @PrimaryKey()
  id!: number;

  @Property({ length: 100, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  descript?: string;

  @Property({ length: 100, nullable: true })
  groupName?: string;

  @Property({ length: 100, nullable: true })
  caption?: string;
}
