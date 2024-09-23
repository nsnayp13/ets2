import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Partner } from './Partner';

@Entity({ schema: 'app' })
export class Warehouse {
  [OptionalProps]?: 'isTransit';

  @PrimaryKey({ length: 8 })
  code!: string;

  @Property({ length: 50, nullable: true })
  name?: string;

  @ManyToOne({ entity: () => Partner, nullable: true })
  branch?: Partner;

  @Property({ nullable: true })
  minqtyEnable?: boolean;

  @ManyToOne({ entity: () => Warehouse, nullable: true })
  main?: Warehouse;

  @ManyToOne({ entity: () => Warehouse, fieldName: 'warehose_code_way', nullable: true })
  warehoseCodeWay?: Warehouse;

  @Property({ default: false })
  isTransit: boolean = false;

  @Unique({ name: 'warehouse_id_key' })
  @Property()
  id!: number;
}
