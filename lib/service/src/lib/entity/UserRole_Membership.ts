import { Entity, ManyToOne, PrimaryKey, Unique } from '@mikro-orm/core';
import { Role_Membership } from './Role_Membership';
import { User } from './User';

@Entity({ schema: 'membership', tableName: 'user_role' })
@Unique({ name: 'user_role_idx', properties: ['user', 'role'] })
export class UserRole_Membership {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => User })
  user!: User;

  @ManyToOne({ entity: () => Role_Membership })
  role!: Role_Membership;
}
