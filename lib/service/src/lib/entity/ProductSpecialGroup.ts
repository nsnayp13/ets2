import {Entity, ManyToOne, PrimaryKey, Ref, Unique} from '@mikro-orm/core';
import {Product} from './Product';
import {SpecialGroupType} from './SpecialGroupType';

@Entity({schema: 'prdt'})
// @Unique({name: 'product_special_group_idx', properties: ['product', 'specialGroupType']})
export class ProductSpecialGroup {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({
      entity: () => Product, ref:
        true
    }
  )
  product!
    :
    Ref<Product>;

  @ManyToOne({
    entity: () => SpecialGroupType, ref:
      true
  })
  specialGroupType!
    :
    Ref<SpecialGroupType>;
}
