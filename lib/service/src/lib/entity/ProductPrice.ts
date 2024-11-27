import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {DCurrency} from './DCurrency';
import {Product} from './Product';
import {ProductPriceType} from './ProductPriceType';
import {UserEntity} from './UserEntity';

@Entity()
@Unique({name: 'product_price_idx', properties: ['productPriceType', 'product']})
export class ProductPrice {
  [OptionalProps]?: 'currency' | 'dateChange';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => Product,, index:
  'product_price_idx1'
}

)
product!
:
Product;

@ManyToOne({entity: () => ProductPriceType,})
productPriceType!
:
ProductPriceType;

@Property({columnType: 'numeric'})
price!
:
string;

@Property({defaultRaw: 'now()'})
dateChange!
:
Date;

@ManyToOne({entity: () => UserEntity,, nullable:
true
})
user ? : UserEntity;

@ManyToOne({
  entity: () => DCurrency,
  fieldName: 'currency',


  default: 'RUR',
})
currency!
:
DCurrency;
}
