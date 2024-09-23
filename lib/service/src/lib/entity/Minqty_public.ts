import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Product} from './Product';
import {Warehouse_Public as Warehouse} from './Warehouse_public';

@Entity({tableName: 'miqty'})
@Unique({name: 'minqty_idx1', properties: ['warehouse', 'product']})
export class Minqty_Public {
  [OptionalProps]?: 'dateChange';

@ManyToOne({entity: () => Product,, index:
  'minqty_idx'
}

)
product!
:
Product;

@Property({nullable: true})
mq ? : number;

@Property({length: 6, defaultRaw: 'now()'})
dateChange!
:
Date;

@PrimaryKey()
id!
:
number;

@ManyToOne({entity: () => Warehouse,})
warehouse!
:
Warehouse;
}
