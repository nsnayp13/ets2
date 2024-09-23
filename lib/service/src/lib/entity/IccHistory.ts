import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Product} from './Product';
import {Warehouse} from './Warehouse';

@Entity({schema: 'prdt'})
export class IccHistory {
  [OptionalProps]?: 'dateChange';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => Product,, index:
  'icc_history_idx'
}

)
product!
:
Product;

@Property({columnType: 'bpchar', length: 8})
warehouseCode!
:
unknown;

@Property({columnType: 'bpchar', length: 1, nullable: true})
iccP ? : unknown;

@Property({columnType: 'bpchar', length: 1, nullable: true})
iccC ? : unknown;

@Property({columnType: 'bpchar', length: 1, nullable: true})
icc ? : unknown;

@Property({defaultRaw: 'now()'})
dateChange!
:
Date;

@ManyToOne({entity: () => Warehouse,})
warehouse!
:
Warehouse;
}
