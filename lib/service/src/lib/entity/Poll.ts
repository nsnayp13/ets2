import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { User } from './User';

@Entity({ schema: 'mngr' })
export class Poll {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => User, nullable: true, index: 'fki_poll_fk_user' })
  user?: User;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dc?: Date;
}
