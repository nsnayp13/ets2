import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {Basket} from './Basket';
import {Customer} from './Customer';
import {DItemStatus} from './DItemStatus';
import {Hit} from './Hit';
import {Offer} from './Offer';
import {Order} from './Order';
import {Price} from './Price';

@Entity({schema: 'ordr'})
@Index({name: 'item_idx_20190325', properties: ['status', 'offer', 'customer', 'basket']})
@Index({name: 'item_idx_hit_offer_order', properties: ['hit', 'offer', 'order']})
@Index({name: 'item_idx_status_code_basket', properties: ['basket', 'status']})
export class Item {
  [OptionalProps]?: 'isFly';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({
      entity: () => DItemStatus, nullable:
        true
      ,
      index: 'item_idx_status_code'
    }
  )
  status ?: DItemStatus;

  @Property({length: 6, nullable: true, defaultRaw: 'now()'})
  dc ?: Date;

  @Property({length: 6, nullable: true, defaultRaw: 'now()'})
  dm ?: Date;

  @ManyToOne({
    entity: () => Offer, nullable:
      true, index:
      'item_idx_offer_id', ref:
      true
  })
  offer ?: Ref<Offer>;

  @ManyToOne({
    entity: () => Customer, index:
      'item_idx_customer_id'
  })
  customer!
    :
    Customer;

  @Property({nullable: true})
  qty ?: number;

  @Property({columnType: 'numeric', nullable: true})
  discountCoef ?: string;

  @ManyToOne({
    entity: () => Order, nullable:
      true, index:
      'item_idx_order_id'
  })
  order ?: Order;

  @Property({columnType: 'float8', nullable: false})
  price
    :
    string;

  @Property({length: 6, nullable: true})
  hitDc ?: Date;

  @ManyToOne({
    entity: () => Basket, nullable:
      true
  })
  basket ?: Basket;

  @ManyToOne({
    entity: () => Hit, nullable:
      true, index:
      'item_idx_hit_id', ref:
      true
  })
  hit ?: Ref<Hit>;

  @Index({name: 'item_idx_product_id'})
  @Property({columnType: 'int8', nullable: true})
  productId ?: string;

  @Property({columnType: 'int8', nullable: true})
  percItemId ?: string;

  @Property({default: false})
  isFly
    :
    boolean = false;

  @Property({fieldName: 'status_1c', length: 50, nullable: true})
  status1c ?: string;

  @Property({columnType: 'int8', nullable: true})
  numberListItemId ?: string;
}
