import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Document} from './Document';
import {Product} from './Product';
import {Product1c} from './Product1c';

@Entity({tableName: 'realization_product'})
@Unique({name: 'realization_product_idx3', properties: ['document', 'positionNumber', 'product']})
export class RealizationProduct_Public {
  [OptionalProps]?: 'isWarehouseGoods';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => Document,})
  document!: Document;

  @Property()
  positionNumber!: number;

  @ManyToOne({
    entity: () => Product,


    index: 'realization_product_idx4',
  })
  product!: Product;

  @Property()
  qty!: number;

  @Property({columnType: 'numeric', nullable: true})
  price?: string;

  @Property({columnType: 'numeric', nullable: true})
  saleSum?: string;

  @Property({columnType: 'numeric', nullable: true})
  saleCostSum?: string;

  @ManyToOne({entity: () => Product1c, fieldName: 'product_1c_id',})
  product1c!: Product1c;

  @Property({default: false})
  isWarehouseGoods: boolean = false;
}
