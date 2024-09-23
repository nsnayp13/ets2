import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Customer } from './Customer';

@Entity({ schema: 'hstry' })
export class Session {
  [OptionalProps]?: 'dc';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ length: 6, defaultRaw: 'now()' })
  dc!: Date;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dm?: Date;

  @Unique({ name: 'session_session_key' })
  @Property({ length: 50 })
  session!: string;

  @ManyToOne({ entity: () => Customer, nullable: true })
  customer?: Customer;

  @Property({ columnType: 'json', nullable: true })
  params?: any;
}
