import {Entity, Index, ManyToOne, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {Hit} from './Hit';
import {Offer} from './Offer';
import {Product} from './Product';

@Entity({schema: 'hstry'})
export class HitOffer {
  @ManyToOne({
      entity: () => Hit, index:
        'hit_offer_idx_hit_id'
    }
  )
  hit!
    :
    Hit;

  @ManyToOne({
    entity: () => Product,
    nullable: true,
    index: 'hit_offer_idx_product_id',
    ref: true,
  })
  product ?: Ref<Product>;

  @Property({columnType: 'float8', nullable: false})
  price
    :
    number;

  @Property({columnType: 'float8', nullable: true})
  coefCalculated ?: string;

  @Property({columnType: 'float8', nullable: true})
  coefMinMarkup ?: string;

  @Index({name: 'hit_offer_idx_srok'})
  @Property({nullable: true})
  srok ?: number;

  @Property({nullable: true})
  rest ?: number;

  @PrimaryKey({columnType: 'int8'})
  id!
    :
    string;

  @Property({columnType: 'float8', nullable: true})
  coefPartner ?: string;

  @ManyToOne({
    entity: () => Offer,
    index: 'hit_offer_idx',
    ref: true,
  })
  offer!
    :
    Ref<Offer>;
}
