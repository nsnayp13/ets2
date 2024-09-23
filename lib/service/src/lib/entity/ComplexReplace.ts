import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { User } from './User';

@Entity({ schema: 'prdt' })
export class ComplexReplace {
  [OptionalProps]?: 'dateChange' | 'isActive';

  @PrimaryKey()
  complexReplaceId!: number;

  @Property({ length: 50, nullable: true })
  name?: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property({ length: 6, defaultRaw: 'now()' })
  dateChange!: Date;

  @ManyToOne({ entity: () => User, nullable: true })
  user?: User;

  @Property({ default: false })
  isActive: boolean = false;
}
