import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {CatalogLevel} from './CatalogLevel';
import {Customer} from './Customer';
import {Product} from './Product';

@Entity({schema: 'cstmr'})
export class CustomerCatalogHits {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => CatalogLevel,, index:
  'customer_catalog_hits_idx1'
}

)
catalogLevel!
:
CatalogLevel;

@ManyToOne({entity: () => Customer,})
customer!
:
Customer;

@ManyToOne({entity: () => Product,, nullable:
true, index
:
'customer_catalog_hits_idx'
})
product ? : Product;

@Property({length: 6, defaultRaw: 'now()'})
dateCreate!
:
Date;
}
