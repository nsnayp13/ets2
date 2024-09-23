import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { QuestionnaireBlock } from './QuestionnaireBlock';

@Entity({ schema: 'mngr' })
export class Questionnaire {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => QuestionnaireBlock })
  questionnaireBlock!: QuestionnaireBlock;

  @Property({ columnType: 'text', nullable: true })
  name?: string;
}
