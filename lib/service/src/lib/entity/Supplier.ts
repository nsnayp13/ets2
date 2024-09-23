import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Branch } from './Branch';
import { DCurrency } from './DCurrency';
import { Location } from './Location';

@Entity({ schema: 'prdt' })
export class Supplier {
  [OptionalProps]?: 'branch' | 'currency';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  dc?: Date;

  @Property({ length: 250, nullable: true })
  name?: string;

  @ManyToOne({ entity: () => Location, nullable: true, index: 'fki_supplier_location' })
  location?: Location;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @ManyToOne({ entity: () => Branch, defaultRaw: '1' })
  branch!: Branch;

  @Property({ columnType: 'json', nullable: true })
  json?: any;

  @ManyToOne({ entity: () => DCurrency, fieldName: 'currency', default: 'RUB' })
  currency!: DCurrency;

  @Property({ nullable: true })
  postponement?: number;

  @Property({ nullable: true })
  shipment?: number;

  @Property({ nullable: true })
  customs?: number;

  @Property({ columnType: 'numeric', nullable: true, defaultRaw: '0.05' })
  baseDuty?: string;
}
