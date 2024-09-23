import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {Customer} from './Customer';

@Entity({schema: 'ordr'})
export class Basket {
  @PrimaryKey()
  id!: number;

  @Property({length: 150, nullable: true})
  title?: string;

  @Property({length: 6, nullable: true})
  dc?: Date;

  @ManyToOne({
    entity: () => Customer,


    nullable: true,
    index: 'fki_customer_id_basket_fkey',
  })
  customer?: Customer;

  @Property({columnType: 'int2', nullable: true, default: 1})
  status?: number = 1;

  @Property({nullable: true})
  active?: boolean;

  @Property({columnType: 'int8', nullable: true})
  ownerId?: string;

  @Property({nullable: true, default: true})
  visible?: boolean = true;

  @Property({columnType: 'int8', nullable: true})
  numberListId?: string;
}
