import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class FeedbackMessage {
  [OptionalProps]?: 'dc' | 'isRead';

  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  customerId?: number;

  @Property({ nullable: true })
  text?: string;

  @Property({ length: 6, defaultRaw: 'now()' })
  dc!: Date;

  @Property({ nullable: true })
  feedbackId?: number;

  @Property({ default: false })
  isRead: boolean = false;
}
