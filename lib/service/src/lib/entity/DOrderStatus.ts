import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: '_d_order_status', schema: 'ordr' })
export class DOrderStatus {
  @PrimaryKey({ columnType: 'bpchar', length: 2 })
  code!: unknown;

  @Property({ length: 250, nullable: true })
  name?: string;

  @Property({ nullable: true })
  nextStatus?: string[];

  @Property({ fieldName: 's1C', columnType: 'int2', nullable: true })
  s1C?: number;
}
