import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ItTask } from './ItTask';
import { User } from './User';

@Entity({ schema: 'mngr' })
export class ItTaskComment {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => User, nullable: true })
  user?: User;

  @Property({ columnType: 'text', nullable: true })
  content?: string;

  @Property({ length: 4, nullable: true })
  dc?: Date;

  @ManyToOne({ entity: () => ItTask, nullable: true })
  task?: ItTask;
}
