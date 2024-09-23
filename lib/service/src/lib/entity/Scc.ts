import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Product} from './Product';
import {SccType} from './SccType';
import {Warehouse} from './Warehouse';

@Entity({schema: 'prdt'})
@Unique({name: 'scc_idx', properties: ['product', 'warehouseCode']})
export class Scc {
  [OptionalProps]?: 'dateChange';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => Product,, index:
  'scc_idx1'
}

)
product!
:
Product;

@Index({name: 'scc_idx2'})
@Property({columnType: 'bpchar', length: 8})
warehouseCode!
:
unknown;

@ManyToOne({entity: () => SccType,})
sccType!
:
SccType;

@Property({length: 6, defaultRaw: 'now()'})
dateChange!
:
Date;

@Property({columnType: 'text', nullable: true})
comment ? : string;

@ManyToOne({entity: () => Warehouse,, nullable:
true
})
warehouse ? : Warehouse;
}
