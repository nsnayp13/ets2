import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'mngr' })
export class QuestionnaireMark {
  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  mark?: number;
}
