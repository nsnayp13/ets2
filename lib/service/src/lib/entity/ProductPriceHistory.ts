import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {InformationSource} from './InformationSource';
import {Product} from './Product';
import {ProductPriceType} from './ProductPriceType';
import {User} from './User';

@Entity()
export class ProductPriceHistory {
  [OptionalProps]?: 'dateChange';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => Product, })
  product!: Product;

  @ManyToOne({entity: () => ProductPriceType, })
  productPriceType!: ProductPriceType;

  @Property({columnType: 'numeric', nullable: true})
  price?: string;

  @Property({defaultRaw: 'now()'})
  dateChange!: Date;

  @ManyToOne({entity: () => User, nullable: true})
  user?: User;

  @ManyToOne({entity: () => InformationSource, nullable: true})
  informationSource?: InformationSource;
}
