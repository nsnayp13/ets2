import {Entity, ManyToOne, PrimaryKey, Unique} from '@mikro-orm/core';
import {Department} from './Department';
import {Module} from './Module';
import {User} from './User';

@Entity({schema: 'membership'})
@Unique({name: 'user_access_department_idx', properties: ['user', 'department', 'module']})
export class UserAccessDepartment {
  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => User,})
  user!: User;

  @ManyToOne({entity: () => Department,})
  department!: Department;

  @ManyToOne({entity: () => Module,})
  module!: Module;
}
