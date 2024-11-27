import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {UserEntity} from './UserEntity';

@Entity({schema: 'mngr'})
export class UserTableFilter {
  @PrimaryKey()
  id!: number;

  @Property({length: 6})
  dateCreate!: Date;

  @ManyToOne({entity: () => UserEntity,})
  user!: UserEntity;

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
