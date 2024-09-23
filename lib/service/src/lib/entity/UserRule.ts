import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Rule } from './Rule';
import { User } from './User';

@Entity({ schema: 'membership' })
export class UserRule {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => User })
  user!: User;

  @ManyToOne({ entity: () => Rule })
  rule!: Rule;

  @Property()
  read!: boolean;

  @Property()
  write!: boolean;
}
