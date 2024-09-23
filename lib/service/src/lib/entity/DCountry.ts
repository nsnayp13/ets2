import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: '_d_country', schema: 'cstmr' })
export class DCountry {
  @PrimaryKey({ columnType: 'bpchar', length: 2 })
  code!: unknown;

  @Property({ length: 250, nullable: true })
  name?: string;
}
