import { Entity, Index, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'common' })
export class Handler {
  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  name?: string;

  @Index({ name: 'common_news_idx' })
  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
