import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class PriceStg {
  [OptionalProps]?: 'dateChange';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'float8', nullable: true })
  prc?: string;

  @Property({ length: 255, nullable: true })
  stg?: string;

  @Property({ length: 6, nullable: true })
  prcDate?: Date;

  @Property()
  idAllNum!: number;

  @Property({ length: 10 })
  warehouseCode!: string;

  @Property({ nullable: true })
  userId?: number;

  @Property({ defaultRaw: 'now()' })
  dateChange!: Date;
}
