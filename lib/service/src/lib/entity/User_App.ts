import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app', tableName: 'user' })
export class User_App {
  [OptionalProps]?: 'active';

  @PrimaryKey()
  id!: number;

  @Property({ length: 100 })
  name!: string;

  @Property({ length: 255, nullable: true })
  fullName?: string;

  @Property({ length: 100, nullable: true })
  domenName?: string;

  @Property({ nullable: true })
  password?: string;

  @Property({ nullable: true, default: false })
  domainEntry?: boolean = false;

  @Property({ default: false })
  active: boolean = false;

  @Property({ nullable: true })
  lastVisit?: Date;

  @Property({ nullable: true })
  userId?: number;
}
