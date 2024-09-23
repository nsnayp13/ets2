import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'mngr' })
export class QuestionnaireBlock {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255, nullable: true })
  name?: string;
}
