import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {User} from './User';

@Entity({schema: 'mngr'})
export class UserTableFilter {
  @PrimaryKey()
  id!: number;

  @Property({length: 6})
  dateCreate!: Date;

  @ManyToOne({entity: () => User,})
  user!: User;

  @Property()
  tableName!: string;

  @Property()
  name!: string;

  @Property({columnType: 'text'})
  filter!: string;

  @Property()
  shared!: boolean;

  @Property({nullable: true})
  dateSuggestType?: string;
}
