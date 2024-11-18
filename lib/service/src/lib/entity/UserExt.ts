import {Entity, ManyToOne, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {CallProvider} from './CallProvider';
import {User} from './User';

@Entity({schema: 'mngr'})
export class UserExt {
  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => User, nullable: false})
  user: User;

  @ManyToOne({entity: () => CallProvider, nullable: false})
  provider: CallProvider;

  @Property({length: 255, nullable: true})
  ext: string | null;
}
