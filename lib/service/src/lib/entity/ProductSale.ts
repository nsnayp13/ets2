import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {Document} from './Document';
import {Product} from './Product';

@Entity({schema: 'prdt'})
export class ProductSale {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => Product})
  product!: Product;

  @Property({length: 6})
  period!: Date;

  @Property()
  qty!: number;

  @Property({columnType: 'numeric'})
  saleCostSum!: string;

  @Property({columnType: 'numeric'})
  saleSum!: string;

  @ManyToOne({entity: () => Document})
  documentSale!: Document;

  @ManyToOne({entity: () => Document,})
  documentRec!: Document;

@ManyToOne({entity: () => Document,, nullable:
  true
}

)
productPartion ? : Document;
}
