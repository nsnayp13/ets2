import { Entity, ManyToOne, OptionalProps, Property } from '@mikro-orm/core';
import { Customer } from './Customer';
import { Offer } from './Offer';

@Entity({ schema: 'ordr' })
export class SmartPrice {
  [OptionalProps]?: 'dc';

  @ManyToOne({ entity: () => Customer, primary: true })
  customer!: Customer;

  @ManyToOne({ entity: () => Offer, primary: true })
  offer!: Offer;

  @Property({ length: 6, defaultRaw: 'now()' })
  dc!: Date;

  @Property({ columnType: 'numeric' })
  discountCoef!: string;

  @Property({ columnType: 'numeric' })
  price!: string;
}
