import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {CallProvider} from './CallProvider';
import {UserEntity} from './UserEntity';
import { UserExt } from '@ets/types';

@Entity({schema: 'mngr', tableName: 'user_ext'})

export class UserExtEntity implements UserExt {
  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => UserEntity, nullable: false})
  user: UserExtEntity;

  @ManyToOne({entity: () => CallProvider, nullable: false})
  provider: CallProvider;

  @Property({length: 255, nullable: true})
  ext: string | null;
}
