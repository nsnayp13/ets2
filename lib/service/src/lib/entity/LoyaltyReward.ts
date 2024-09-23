import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {Loyalty} from './Loyalty';
import {Realization} from './Realization';

@Entity()
export class LoyaltyReward {
  [OptionalProps]?: 'available' | 'dateCreate';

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

  @Property({columnType: 'int2'})
  value!
    :
    number;

  @Property({nullable: true})
  description ?: string;

  @Property({length: 6, defaultRaw: 'now()'})
  dateCreate!
    :
    Date;

  @ManyToOne({
    entity: () => Realization,
    nullable: true,
    ref: true,
  })
  realization ?: Ref<Realization>;

  @Property({default: false})
  available
    :
    boolean = false;
}
