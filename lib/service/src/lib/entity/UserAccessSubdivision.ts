import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { Partner } from './Partner';
import { User } from './User';

@Entity({ schema: 'membership' })
@Unique({ name: 'user_access_subdivision_idx', properties: ['user', 'subdivision'] })
export class UserAccessSubdivision {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => User })
  user!: User;

  @ManyToOne({ entity: () => Partner })
  subdivision!: Partner;
}
