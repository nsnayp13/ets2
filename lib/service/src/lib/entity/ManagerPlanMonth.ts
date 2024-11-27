import {Entity, Index, ManyToOne, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {UserEntity} from './UserEntity';

@Entity({schema: 'mngr'})
@Unique({name: 'manager_plan_month_idx2', properties: ['user', 'period']})
export class ManagerPlanMonth {
  @PrimaryKey()
  id!: number;

@ManyToOne({entity: () => UserEntity,, index:
  'manager_plan_month_idx'
}

)
user!
:
UserEntity;

@Property()
isFixed!
:
boolean;

@Index({name: 'manager_plan_month_idx1'})
@Property({columnType: 'date'})
period!
:
string;

@Property({columnType: 'numeric', nullable: true})
plan ? : string;

@Property({columnType: 'numeric', nullable: true})
planByMarkup ? : string;

@Property({columnType: 'numeric', nullable: true})
factByMarkup ? : string;

@Property({columnType: 'numeric', nullable: true})
planTotalIncome ? : string;

@Property({columnType: 'numeric', nullable: true})
factTotalIncome ? : string;

@Property({columnType: 'numeric', nullable: true})
fact ? : string;
}
