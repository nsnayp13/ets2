import {
  Collection,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  OptionalProps,
  PrimaryKey,
  Property,
  Ref,
} from '@mikro-orm/core';
import { Address } from './Address';
import { Branch } from './Branch';
import { Customer } from './Customer';
import { DOrderStatus } from './DOrderStatus';
import { Item } from './Item';

@Entity({ schema: 'ordr' })
export class Order {
  [OptionalProps]?: 'branch' | 'createdIn1c';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => DOrderStatus, nullable: true })
  status?: DOrderStatus;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dc?: Date;

  @Index({ name: 'order_idx' })
  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dm?: Date;

  @Property({ length: 6, nullable: true })
  dt?: Date;

  @ManyToOne({ entity: () => Customer, nullable: false, ref: true })
  customer: Ref<Customer>;

  @ManyToOne({ entity: () => Address, nullable: true })
  address?: Address;

  @Property({ columnType: 'text', nullable: true })
  comment?: string;

  @ManyToOne({ entity: () => Branch, defaultRaw: '1' })
  branch!: Branch;

  @Property({ columnType: 'int8', nullable: true })
  parentId?: string;

  @Property({ columnType: 'int8', nullable: true })
  companyId?: string;

  @Property({ fieldName: 'created_in_1c', default: false })
  createdIn1c: boolean = false;

  @OneToMany(() => Item, (i: Item) => i.order)
  items = new Collection<Item>(this);
}
