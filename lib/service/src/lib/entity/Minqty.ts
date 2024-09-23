import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class Minqty {
  @PrimaryKey()
  @Property({ columnType: 'int8' })
  id!: string;

  @Property({ nullable: true })
  idAllNum?: number;

  @Property({ length: 10, nullable: true })
  warehouseCode?: string;

  @Property({ nullable: true })
  mq?: number;

  @Property({ nullable: true, defaultRaw: 'now()' })
  dateUpdate?: Date;

  @Property({ nullable: true })
  userId?: number;

  @Property({ length: 50, nullable: true })
  source?: string;
}
