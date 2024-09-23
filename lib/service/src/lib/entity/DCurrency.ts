import { Entity, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';

@Entity({ tableName: '_d_currency', schema: 'prdt' })
export class DCurrency {
  [OptionalProps]?: 'dt';

  @PrimaryKey({ columnType: 'bpchar', length: 3 })
  code!: unknown;

  @Property({ length: 250, nullable: true })
  name?: string;

  @Property({ columnType: 'numeric', nullable: true })
  rate?: string;

  @Property({ length: 6, defaultRaw: 'now()' })
  dt!: Date;

  @Unique({ name: '_d_currency_currency_code_key' })
  @Property()
  currencyCode!: number;
}
