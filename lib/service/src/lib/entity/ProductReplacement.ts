import { Entity, ManyToOne, Property } from '@mikro-orm/core';
import { Product } from './Product';

@Entity({ schema: 'prdt' })
export class ProductReplacement {
  @ManyToOne({ entity: () => Product, fieldName: 'product_id_source', primary: true })
  productIdSource!: Product;

  @ManyToOne({ entity: () => Product, fieldName: 'product_id_replace', primary: true })
  productIdReplace!: Product;

  @Property({ columnType: 'numeric', nullable: true })
  price?: string;
}
