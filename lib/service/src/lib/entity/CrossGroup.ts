import {Collection, Entity, ManyToOne, OneToMany, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Product} from './Product';
import {ProductGroup} from './ProductGroup';

@Entity({schema: 'prdt'})
export class CrossGroup {
  [OptionalProps]?: 'dateChange' | 'unionEnable';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Unique({name: 'cross_group_idx_old'})
  @Property({columnType: 'int8', nullable: true})
  crossGroupOld?: string;

  @Property({length: 6, nullable: true})
  dc?: Date;

  @Property({length: 255, nullable: true})
  name?: string;

  @Property({columnType: 'int8', nullable: true})
  alternGroup?: string;

  @Property({columnType: 'text', nullable: true})
  tech?: string;

  @Property({default: true})
  unionEnable: boolean = true;

  @Property({length: 6, defaultRaw: 'now()'})
  dateChange!: Date;

  @ManyToOne({
    entity: () => Product,
    nullable: true,
    index: 'cross_group_idx1',
  })
  genericProduct?: Product;

  @ManyToOne({
    entity: () => ProductGroup,
    nullable: true,
    index: 'cross_group_idx',
  })
  productGroup?: ProductGroup;

  @OneToMany(() => Product, (product) => product.crossGroup)
  products = new Collection<Product>(this);
}
