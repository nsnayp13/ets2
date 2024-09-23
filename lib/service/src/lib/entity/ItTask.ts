import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ItTaskCategory } from './ItTaskCategory';
import { ItTaskSize } from './ItTaskSize';
import { ItTaskStatus } from './ItTaskStatus';
import { User } from './User';

@Entity({ schema: 'mngr' })
export class ItTask {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'text', nullable: true })
  title?: string;

  @Property({ columnType: 'text', nullable: true })
  content?: string;

  @Property({ columnType: 'date', nullable: true })
  dc?: string;

  @ManyToOne({ entity: () => User, nullable: true })
  user?: User;

  @ManyToOne({ entity: () => ItTaskSize, nullable: true })
  size?: ItTaskSize;

  @ManyToOne({ entity: () => ItTaskCategory, nullable: true })
  category?: ItTaskCategory;

  @ManyToOne({ entity: () => ItTaskStatus, nullable: true })
  status?: ItTaskStatus;

  @Property({ nullable: true, default: false })
  hidden?: boolean = false;
}
