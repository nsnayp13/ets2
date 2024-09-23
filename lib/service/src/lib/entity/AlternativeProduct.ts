import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {AlternativeGroup} from './AlternativeGroup';
import {Product} from './Product';

@Entity({schema: 'prdt'})
export class AlternativeProduct {
  [OptionalProps]?: 'isVisible';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({
    entity: () => AlternativeGroup,
    fieldName: 'alternative_group_id',

    index: 'alternative_product_idx',
  })
  alternativeGroupId!: AlternativeGroup;

  @ManyToOne({entity: () => Product, index: 'alternative_product_idx1'})
  product!: Product;

  @Property({length: 250, nullable: true})
  paramRelation?: string;

  @Property({default: true})
  isVisible: boolean = true;
}
