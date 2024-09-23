import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Customer } from './Customer';

@Entity({ schema: 'cstmr' })
export class CustomerPhone {
  @ManyToOne({ entity: () => Customer })
  customer!: Customer;

  @Property({ columnType: 'int8' })
  phoneNumber!: string;

  @PrimaryKey({ columnType: 'int8' })
  id!: string;
}
