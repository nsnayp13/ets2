import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {CallProvider} from './CallProvider';
import {UserEntity} from './UserEntity';

@Entity({schema: 'mngr'})
export class UserExt {
  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => UserEntity, nullable: false})
  user: UserEntity;

  @ManyToOne({entity: () => CallProvider, nullable: false})
  provider: CallProvider;

  @Property({length: 255, nullable: true})
  ext: string | null;
}
