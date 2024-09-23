import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class Feedback {
  [OptionalProps]?: 'dc';

  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  customerId?: number;

  @Property({ nullable: true })
  topicId?: number;

  @Property({ length: 6, defaultRaw: 'now()' })
  dc!: Date;

  @Property({ nullable: true })
  statusId?: number;

  @Property({ length: 6, nullable: true })
  dateAcception?: Date;

  @Property({ length: 6, nullable: true })
  dateClosing?: Date;
}
