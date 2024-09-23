import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {Loyalty} from './Loyalty';
import {LoyaltyProductParam} from './LoyaltyProductParam';
import {Order} from './Order';

@Entity()
export class LoyaltyProductOrder {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({
      entity: () => LoyaltyProductParam, ref:
        true
    }
  )
  loyaltyProductParam!
    :
    Ref<LoyaltyProductParam>;

  @ManyToOne({
    entity: () => Order, ref:
      true
  })
  order!
    :
    Ref<Order>;

  @Property()
  price!
    :
    number;

  @ManyToOne({
    entity: () => Loyalty, nullable:
      true
  })
  loyalty ?: Loyalty;

  @Property({length: 6, defaultRaw: 'now()'})
  dateCreate!
    :
    Date;

  @Property({columnType: 'int2', nullable: true})
  qty ?: number;
}
