import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class FeedbackTopic {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255, nullable: true })
  name?: string;
}
