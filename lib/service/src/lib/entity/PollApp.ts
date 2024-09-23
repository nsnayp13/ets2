import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {Poll} from './Poll';
import {User} from './User';

@Entity({schema: 'mngr'})
export class PollApp {
  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => User,})
  user!: User;

  @Property()
  appId!: number;

  @Property({nullable: true})
  rating?: number;

  @Property({columnType: 'text', nullable: true})
  pros?: string;

  @Property({columnType: 'text', nullable: true})
  cons?: string;

  @ManyToOne({entity: () => Poll, nullable: true, index: 'fki_poll_app_fk_poll'})
  poll?: Poll;
}
