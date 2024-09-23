import {Entity, ManyToOne, OneToOne, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {LoyaltyProductParam} from './LoyaltyProductParam';
import {Product} from './Product';
import {Realization} from './Realization';

@Entity({schema: 'public'})
export class LoyaltyRealization {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @OneToOne({entity: () => Realization})
  realization!: Realization;

  @ManyToOne({
      entity: () => Product,
    }
  )
  product!: Product;

  @Property({columnType: 'int2', nullable: true})
  qty ?: number;
}
