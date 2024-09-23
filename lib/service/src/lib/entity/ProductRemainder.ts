import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Product} from './Product';
import {Warehouse_Public} from './Warehouse_public';

@Entity()
export class ProductRemainder {
  [OptionalProps]?: 'costSum' | 'quantity';

  @PrimaryKey({columnType: 'date'})
  period!: string;

@ManyToOne({entity: () => Warehouse_Public,, primary:
  true
}

)
warehouse!
:
Warehouse_Public;

@ManyToOne({entity: () => Product,, primary:
true
})
product!
:
Product;

@Property({columnType: 'numeric', defaultRaw: '0'})
quantity!
:
string;

@Property({columnType: 'numeric', defaultRaw: '0'})
costSum!
:
string;
}
