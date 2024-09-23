import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class PriceStgHistory {
  [OptionalProps]?: 'dateChange';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'float8', nullable: true })
  prcOld?: string;

  @Property({ columnType: 'float8', nullable: true })
  prcNew?: string;

  @Property({ length: 255, nullable: true })
  stgOld?: string;

  @Property({ length: 255, nullable: true })
  stgNew?: string;

  @Property({ length: 6, nullable: true })
  prcDateOld?: Date;

  @Property({ length: 6, nullable: true })
  prcDateNew?: Date;

  @Property()
  idAllNum!: number;

  @Property({ length: 10 })
  warehouseCode!: string;

  @Property({ nullable: true })
  userId?: number;

  @Property({ defaultRaw: 'now()' })
  dateChange!: Date;
}
