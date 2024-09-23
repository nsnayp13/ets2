import {Entity, ManyToOne, PrimaryKey, Unique} from '@mikro-orm/core';
import {Partner} from './Partner';
import {User} from './User';

@Entity({schema: 'membership'})
@Unique({name: 'user_access_department_site_idx', properties: ['user', 'department']})
export class UserAccessDepartmentSite {
  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => User,})
  user!: User;

  @ManyToOne({entity: () => Partner,})
  department!: Partner;
}
