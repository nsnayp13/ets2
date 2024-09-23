import { Entity, PrimaryKey, Property, Unique } from '@mikro-orm/core';

@Entity({ schema: 'ordr' })
export class TransportRoute {
  @PrimaryKey()
  id!: number;

  @Unique({ name: 'transport_route_name_key' })
  @Property({ length: 150 })
  name!: string;

  @Property({ columnType: 'float4', nullable: true })
  wgt5?: number;

  @Property({ columnType: 'float4', nullable: true })
  wgt30?: number;
}
