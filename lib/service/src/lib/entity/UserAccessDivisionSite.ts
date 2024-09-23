import {Entity, ManyToOne, PrimaryKey} from '@mikro-orm/core';
import {Department} from './Department';
import {User} from './User';

@Entity({schema: 'membership'})
export class UserAccessDivisionSite {
  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => User,})
  user!: User;

  @ManyToOne({entity: () => Department,})
  division!: Department;
}
