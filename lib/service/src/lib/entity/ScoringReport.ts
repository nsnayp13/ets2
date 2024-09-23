import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {Company} from './Company';
import {User} from './User';

@Entity({schema: 'mngr'})
export class ScoringReport {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => Company, nullable: true})
  company?: Company;

  @ManyToOne({entity: () => User, nullable: true})
  manager?: User;

  @Property({length: 6, nullable: true})
  date?: Date;
}
