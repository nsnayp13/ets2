import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {Product} from './Product';
import {RefundRequest} from './RefundRequest';

@Entity()
export class RefundRequestProducts {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => RefundRequest,})
  refundRequest!: RefundRequest;

  @ManyToOne({entity: () => Product,})
  product!: Product;

  @Property()
  qty!: number;

  @Property()
  nameFromDocument!: string;

  @Property()
  priceFromDocument!: number;

  @Property({nullable: true})
  gtd?: string;
}
