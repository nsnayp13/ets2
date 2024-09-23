import {Entity, ManyToOne, PrimaryKey} from '@mikro-orm/core';
import {Questionnaire} from './Questionnaire';
import {QuestionnaireMark} from './QuestionnaireMark';
import {ScoringReport} from './ScoringReport';

@Entity({schema: 'mngr'})
export class ScoringData {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => Questionnaire, nullable: true})
  question?: Questionnaire;

  @ManyToOne({entity: () => QuestionnaireMark, nullable: true})
  mark?: QuestionnaireMark;

@ManyToOne({entity: () => ScoringReport,, nullable:
  true
}

)
report ? : ScoringReport;
}
