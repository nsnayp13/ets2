import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Brand} from './Brand';
import {Customer} from './Customer';
import {DDiscountType} from './DDiscountType';

@Entity({schema: 'cstmr'})
export class DiscountByBrand {
  [OptionalProps]?: 'active';

  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => Customer, nullable: true, index: 'idx_customer'})
  customer?: Customer;

  @ManyToOne({entity: () => Brand, nullable: true, index: 'fki_brand_id_dbb_fkey'})
  brand?: Brand;

  @ManyToOne({entity: () => DDiscountType, nullable: true, index: 'fki_dt_dbb_fkey'})
  discountType?: DDiscountType;

  @Property({default: false})
  active: boolean = false;

@ManyToOne({entity: () => DDiscountType,, nullable:
  true
}

)
discountTypeNew ? : DDiscountType;
}
