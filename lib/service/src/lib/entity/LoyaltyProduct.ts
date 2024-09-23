import { Collection, Entity, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { LoyaltyProductImages } from './LoyaltyProductImages';
import { LoyaltyProductParam } from './LoyaltyProductParam';

@Entity()
export class LoyaltyProduct {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property()
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property()
  price!: number;

  @Property()
  enabled!: boolean;

  @Property()
  selfmade: boolean = false;

  @Property()
  basketProgram: boolean = false;

  @Property()
  basketProgramMinSum?: number;

  @Property({ nullable: true })
  typeId?: number;

  @Property({ nullable: true, default: 1 })
  max?: number = 1;

  @OneToMany(() => LoyaltyProductParam, (lp) => lp.loyaltyProduct)
  loyaltyProductParams = new Collection<LoyaltyProductParam>(this);

  @OneToMany(() => LoyaltyProductImages, (lp) => lp.loyaltyProduct)
  images = new Collection<LoyaltyProductImages>(this);
}
