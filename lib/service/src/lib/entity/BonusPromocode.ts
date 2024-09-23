import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {BonusPerson} from './BonusPerson';

@Entity()
export class BonusPromocode {
  [OptionalProps]?: 'dateCreate' | 'recieved';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property()
  price!: number;

  @Property({length: 6, defaultRaw: 'now()'})
  dateCreate!: Date;

  @Property({length: 6, nullable: true})
  dateRecieve?: Date;

  @Property({nullable: true})
  promocode?: string;

  @Property({default: false})
  recieved: boolean = false;

  @ManyToOne({
    entity: () => BonusPerson,
    fieldName: 'bonus_person',


    ref: true,
  })
  bonusPerson!: Ref<BonusPerson>;
}
