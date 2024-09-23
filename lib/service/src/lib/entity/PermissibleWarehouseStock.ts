import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Product} from './Product';
import {Warehouse_Public as Warehouse} from './Warehouse_public';

@Entity()
@Unique({name: 'permissible_warehouse_stock_idx2', properties: ['warehouse', 'product']})
export class PermissibleWarehouseStock {
  [OptionalProps]?: 'avgPriceCost';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => Product,, index:
  'permissible_warehouse_stock_idx'
}

)
product!
:
Product;

@Index({name: 'permissible_warehouse_stock_idx1'})
@Property({length: 8})
warehouseCode!
:
string;

@Property()
minStock!
:
number;

@Property()
maxStock!
:
number;

@Property({columnType: 'numeric', defaultRaw: '0'})
avgPriceCost!
:
string;

@ManyToOne({entity: () => Warehouse,})
warehouse!
:
Warehouse;
}
