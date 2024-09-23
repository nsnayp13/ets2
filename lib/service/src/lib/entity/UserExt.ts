import { Entity, ManyToOne, PrimaryKey, Property, Ref } from '@mikro-orm/core';
import { CallProvider } from './CallProvider';
import { User } from './User';

@Entity({ schema: 'mngr' })
export class UserExt {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => User, nullable: true, ref: true })
  user?: Ref<User>;

  @ManyToOne({ entity: () => CallProvider, nullable: true, ref: true })
  provider?: Ref<CallProvider>;

  @Property({ length: 255, nullable: true })
  ext?: string;
}
