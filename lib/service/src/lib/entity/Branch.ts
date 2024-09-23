import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Customer } from './Customer';

@Entity({ schema: 'mngr' })
export class Branch {
  [OptionalProps]?: 'dc' | 'hasOwnPrice' | 'trustedPrice' | 'uid';

  @PrimaryKey()
  id!: number;

  @Property({ columnType: 'date', defaultRaw: 'now()' })
  dc!: string;

  @Property({ columnType: 'uuid', defaultRaw: 'uuid_generate_v4()' })
  uid!: string;

  @Property({ columnType: 'date', nullable: true })
  dd?: string;

  @Property({ length: 150, nullable: true })
  name?: string;

  @ManyToOne({ entity: () => Customer, nullable: true })
  admin?: Customer;

  @Property({ default: false })
  trustedPrice: boolean = false;

  @Property({ default: true })
  hasOwnPrice: boolean = true;
}
