import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { PartnerMap } from './PartnerMap';
import { Price } from './Price';

@Entity({ schema: 'partner' })
export class PriceException {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => PartnerMap, nullable: true, index: 'price_ex_partner_idx' })
  partnerMap?: PartnerMap;

  @ManyToOne({ entity: () => Price, nullable: true, index: 'price_ex_price_idx' })
  price?: Price;

  @Property({ columnType: 'float8', nullable: true })
  rate?: string;

  @Property({ columnType: 'int2', nullable: true })
  timeframe?: number;

  @Property({ columnType: 'int2', nullable: true })
  airTimeframe?: number;

  @Property({ columnType: 'float8', nullable: true })
  airPrice?: string;

  @Property({ nullable: true, default: true })
  active?: boolean = true;

  @Property({ nullable: true, default: true })
  airActive?: boolean = true;
}
