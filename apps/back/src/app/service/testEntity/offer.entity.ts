import {

  Entity,

  ManyToOne,

  PrimaryKey,
  Property,

} from '@mikro-orm/core';
// import {Item} from './Item';
import {PriceListEntity} from './price-list.entity';
import {ProductEntity} from './product.entity';

// import {HitOffer} from './HitOffer';

@Entity({schema: 'prdt', tableName: 'offer'})
export class OfferEntity {

  @PrimaryKey({columnType: 'int8'})
  id!: number;

  @Property({length: 6, defaultRaw: 'now()', fieldName: 'dc'})
  dateCreate!: Date;

  // @Property({length: 6, defaultRaw: 'now()'})
  // dm!: Date;

  @ManyToOne({entity: () => ProductEntity, nullable: false})
  product: ProductEntity;

  @ManyToOne({fieldName: 'price_id', entity: () => PriceListEntity})
  priceList: PriceListEntity;

  @Property({columnType: 'numeric', nullable: false})
  price: number;

  // @Property({columnType: 'numeric', nullable: true})
  // cost ?: string;

  @Property({nullable: false})
  rest: number;


  @Property({default: true, nullable: false})
  isActual = true;

  @Property({length: 255, nullable: true})
  name: string | null;

  @Property({columnType: 'numeric', nullable: true})
  weight: string | null;

  // @Property({columnType: 'int8', nullable: true})
  // brandId : string;

  // @Property({columnType: 'numeric', nullable: true})
  // costR ?: string;
  //
  // @Property({columnType: 'numeric', nullable: true})
  // pricePurchase ?: string;

  @Property({columnType: 'numeric', nullable: true})
  minPrice: string | null;

  // @Property({nullable: true})
  // receiptNumber ?: string;

  // @Property({columnType: 'int2', nullable: true})
  // deliveryDaysOffer ?: number;

  // @Property({nullable: true, default: '0'})
  // docId ?: string;

  @Property({default: 1, nullable: false})
  multQtySale: number = 1;

  // @OneToMany(() => Item, (item) => item.offer)
  // items = new Collection<Item>(this);
  //
  // @OneToMany(() => HitOffer, (item) => item.offer)
  // hitOffers = new Collection<HitOffer>(this);
}
