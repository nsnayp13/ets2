import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Customer} from './Customer';
import {Product} from './Product';

@Entity({schema: 'cstmr'})
export class StockSuggestion {
  [OptionalProps]?: 'dc';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => Customer,})
  customer!: Customer;

  @Property({columnType: 'text', nullable: true})
  comment?: string;

  @Property()
  qty!: number;

  @Property({columnType: 'text', nullable: true})
  personalData?: string;

@ManyToOne({entity: () => Product,, index:
  'stock_suggestion_idx'
}

)
product!
:
Product;

@Property({length: 6, defaultRaw: 'now()'})
dc!
:
Date;
}
