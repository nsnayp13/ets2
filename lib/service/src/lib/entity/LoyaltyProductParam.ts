import {Entity, ManyToOne, OneToOne, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {LoyaltyProduct} from './LoyaltyProduct';
import {Product} from './Product';

@Entity({schema: 'public'})
export class LoyaltyProductParam {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({
      entity: () => LoyaltyProduct, ref:
        true
    }
  )
  loyaltyProduct!
    :
    Ref<LoyaltyProduct>;

  @Property({nullable: true})
  paramValue ?: string;

  @OneToOne({entity: () => Product, ref: true})
  product!
    :
    Ref<Product>;
}
