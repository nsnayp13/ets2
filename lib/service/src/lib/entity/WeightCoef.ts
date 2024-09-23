import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { TransportRoute } from './TransportRoute';

@Entity({ schema: 'ordr' })
export class WeightCoef {
  @ManyToOne({ entity: () => TransportRoute, primary: true })
  route!: TransportRoute;

  @PrimaryKey({ columnType: 'float4' })
  whtFrom!: number;

  @PrimaryKey({ columnType: 'float4' })
  whtTo!: number;

  @Property({ columnType: 'numeric', nullable: true })
  coef?: string;

  @Property({ columnType: 'int2', nullable: true })
  deliveryDays?: number;
}
