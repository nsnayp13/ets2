import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Company } from './Company';
import { Order } from './Order';
import { Souvenir } from './Souvenir';

@Entity({ schema: 'ordr' })
@Unique({ name: 'single_souvenir_order_idx', properties: ['souvenir', 'company'] })
export class SingleSouvenirOrder {
  [OptionalProps]?: 'isOrdered';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => Souvenir })
  souvenir!: Souvenir;

  @Property({ default: false })
  isOrdered: boolean = false;

  @ManyToOne({ entity: () => Order, nullable: true })
  order?: Order;

  @ManyToOne({ entity: () => Company, nullable: true })
  company?: Company;
}
