import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'common' })
export class AppEvent {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ length: 6, defaultRaw: 'now()' })
  dateCreate!: Date;

  @Property()
  senderId!: number;

  @Property({ length: 255, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
