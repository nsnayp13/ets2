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
  Unique,
} from '@mikro-orm/core';
import {Item} from './Item';
import {Price} from './Price';
import {Product} from './Product';
import {HitOffer} from './HitOffer';

@Entity({schema: 'prdt'})
export class Offer {

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property({length: 6, defaultRaw: 'now()'})
  dc!: Date;

  @Property({length: 6, defaultRaw: 'now()'})
  dm!: Date;

  @ManyToOne({
      entity: () => Product, index:
        'offer_idx'

    }
  )
  product!
    :
    Product;

  @ManyToOne({
    name: 'price_id', entity: () => Price
  })
  priceList!
    :
    Price;

  @Property({columnType: 'numeric', nullable: false})
  price: number;

  @Property({columnType: 'numeric', nullable: true})
  cost ?: string;

  @Property({nullable: false})
  rest: number;


  @Property({default: true})
  isActual = true;

  @Property({length: 255, nullable: true})
  name ?: string;

  @Property({columnType: 'numeric', nullable: true})
  weight ?: string;

  @Property({columnType: 'int8', nullable: true})
  brandId ?: string;

  @Property({columnType: 'numeric', nullable: true})
  costR ?: string;

  @Property({columnType: 'numeric', nullable: true})
  pricePurchase ?: string;

  @Property({columnType: 'numeric', nullable: true})
  minPrice ?: string;

  @Property({nullable: true})
  receiptNumber ?: string;

  @Property({columnType: 'int2', nullable: true})
  deliveryDaysOffer ?: number;

  @Property({nullable: true, default: '0'})
  docId ?: string;

  @Property({default: 1})
  multQtySale
    :
    number = 1;

  @OneToMany(() => Item, (item) => item.offer)
  items = new Collection<Item>(this);

  @OneToMany(() => HitOffer, (item) => item.offer)
  hitOffers = new Collection<HitOffer>(this);
}
