import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'common' })
export class News {
  [OptionalProps]?: 'articleType' | 'creationDate';

  @PrimaryKey()
  id!: number;

  @Property({ columnType: 'text', nullable: true })
  title?: string;

  @Property({ columnType: 'text', nullable: true })
  content?: string;

  @Property({ length: 255, nullable: true })
  pic?: string;

  @Property({ defaultRaw: 'now()' })
  creationDate!: Date;

  @Property({ length: 255, default: 'news' })
  articleType!: string;

  @Property({ length: 255, nullable: true })
  city?: string;
}
