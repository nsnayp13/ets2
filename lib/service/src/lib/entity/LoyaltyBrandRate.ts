import {Entity, ManyToOne, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {Brand} from './Brand';
import {Loyalty} from './Loyalty';

@Entity()
export class LoyaltyBrandRate {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({
      entity: () => Loyalty, ref:
        true
    }
  )
  loyalty!
    :
    Ref<Loyalty>;

  @ManyToOne({
    entity: () => Brand, ref:
      true
  })
  brand!
    :
    Ref<Brand>;

  @Property({columnType: 'int2'})
  rate!
    :
    number;
}
