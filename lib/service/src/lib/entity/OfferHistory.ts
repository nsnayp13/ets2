import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {PriceLoad} from './PriceLoad';
import {Product} from './Product';

@Entity({schema: 'prdt'})
export class OfferHistory {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => Product,, index:
  'offer_history_idx'
}

)
product!
:
Product;

@ManyToOne({entity: () => PriceLoad,, index:
'offer_history_idx2'
})
priceLoad!
:
PriceLoad;

@Property({columnType: 'numeric', nullable: true})
cost ? : string;

@Property({columnType: 'numeric', nullable: true})
price ? : string;

@Property({nullable: true})
rest ? : number;

@Property({nullable: true, default: true})
isActual ? : boolean = true;

@Property({length: 255, nullable: true})
name ? : string;

@Property({columnType: 'numeric', nullable: true})
weight ? : string;

@Property({columnType: 'numeric', nullable: true})
costR ? : string;

@Property({columnType: 'int8', nullable: true})
brandId ? : string;

@Property({columnType: 'numeric', nullable: true})
priceSell ? : string;

@Property({columnType: 'numeric', nullable: true})
pricePurchase ? : string;
}
