import { Entity, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Price } from './Price';

@Entity({ schema: 'partner' })
export class Partner {
  @PrimaryKey()
  id!: number;

  @Property({ length: 300, nullable: true })
  title?: string;

  @Unique({ name: 'partner_idx' })
  @Property({ fieldName: 'c1_id', length: 25, nullable: true })
  c1Id?: string;

  @Property({ length: 255, nullable: true })
  address?: string;

  @Property({ length: 255, nullable: true })
  workTime?: string;

  @Property({ length: 255, nullable: true })
  telephone?: string;

  @Property({ length: 255, nullable: true })
  email?: string;

  @Property({ nullable: true })
  map?: string;

  @Property({ nullable: true })
  timezone?: number;

  @ManyToOne({ entity: () => Price, nullable: true })
  localPrice?: Price;

  @Property({ length: 8, nullable: true })
  warehouseCode?: string;

  @Property({ length: 255, nullable: true })
  shortName?: string;
}
