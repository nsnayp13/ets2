import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {ComplexReplace} from './ComplexReplace';
import {Product} from './Product';

@Entity({schema: 'prdt'})
export class ComplexReplaceProduct {
  [OptionalProps]?: 'isSource' | 'quantity' | 'searchEnable';

  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => Product, index: 'complex_replace_product_idx1'})
  product!: Product;

  @Property({default: 1})
  quantity: number = 1;

  @Property({default: true})
  isSource: boolean = true;

  @ManyToOne({
    entity: () => ComplexReplace,
    fieldName: 'complex_replace_id',

    index: 'complex_replace_product_idx',
  })
  complexReplaceId!: ComplexReplace;

  @Property({default: false})
  searchEnable: boolean = false;

  @Property({nullable: true})
  number?: number;
}
