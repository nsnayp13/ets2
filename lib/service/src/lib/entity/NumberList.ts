import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Customer } from './Customer';
import { User } from './User';

@Entity({ schema: 'ordr' })
export class NumberList {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => User })
  user!: User;

  @ManyToOne({ entity: () => Customer })
  customer!: Customer;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dateCreate?: Date;

  @Property({ columnType: 'int8', nullable: true })
  basketId?: string;
}
