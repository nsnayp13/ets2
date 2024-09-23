import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Product} from './Product';
import {Warehouse} from './Warehouse';

@Entity({schema: 'prdt'})
@Unique({name: 'icc_idx', properties: ['warehouse', 'product']})
export class Icc {
  [OptionalProps]?: 'dateChange';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => Product,, index:
  'icc_idx1'
}

)
product!
:
Product;

@Property({columnType: 'bpchar', length: 8})
warehouseCode!
:
unknown;

@Property({columnType: 'bpchar', length: 1})
iccP!
:
unknown;

@Property({columnType: 'bpchar', length: 1})
iccC!
:
unknown;

@Property({columnType: 'bpchar', length: 1})
icc!
:
unknown;

@Property({length: 6, defaultRaw: 'now()'})
dateChange!
:
Date;

@ManyToOne({entity: () => Warehouse,})
warehouse!
:
Warehouse;
}
