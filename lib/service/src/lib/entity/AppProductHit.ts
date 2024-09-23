import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Product} from './Product';
import {User} from './User';

@Entity()
export class AppProductHit {
  [OptionalProps]?: 'dateHit';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => Product, index: 'app_product_hit_idx'})
  product!: Product;

  @ManyToOne({entity: () => User})
  user!: User;

  @Property({length: 6, defaultRaw: 'now()'})
  dateHit!: Date;
}
