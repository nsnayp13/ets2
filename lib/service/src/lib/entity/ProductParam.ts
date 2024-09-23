import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {InformationSource} from './InformationSource';
import {Product} from './Product';
import {ProductParamType} from './ProductParamType';

@Entity({schema: 'prdt'})
export class ProductParam {
  [OptionalProps]?: 'dateChange';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property()
  name!: string;

  @Property({columnType: 'text'})
  value!: string;

  @ManyToOne({entity: () => ProductParamType, nullable: true})
  productParamType?: ProductParamType;

@ManyToOne({entity: () => Product,, index:
  'product_param_idx'
}

)
product!
:
Product;

@Property({defaultRaw: 'now()'})
dateChange!
:
Date;

@ManyToOne({entity: () => InformationSource,})
informationSource!
:
InformationSource;
}
