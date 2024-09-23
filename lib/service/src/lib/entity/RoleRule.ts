import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Role } from './Role';
import { Rule } from './Rule';

@Entity({ schema: 'membership' })
export class RoleRule {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => Role })
  role!: Role;

  @ManyToOne({ entity: () => Rule })
  rule!: Rule;

  @Property()
  read!: boolean;

  @Property()
  write!: boolean;
}
