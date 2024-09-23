import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ItTask } from './ItTask';
import { User } from './User';

@Entity({ schema: 'mngr' })
export class ItTaskRating {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => User, nullable: true })
  user?: User;

  @Property({ nullable: true })
  rating?: number;

  @ManyToOne({ entity: () => ItTask, nullable: true })
  task?: ItTask;
}
