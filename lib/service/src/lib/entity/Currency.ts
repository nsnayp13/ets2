import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { DCurrency } from './DCurrency';

@Entity({ schema: 'hstry' })
@Unique({ name: 'uk_currency_rate_by_date', properties: ['currency', 'dt'] })
export class Currency {
  [OptionalProps]?: 'dt';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => DCurrency })
  currency!: DCurrency;

  @Property({ columnType: 'date', defaultRaw: 'now()' })
  dt!: string;

  @Property({ columnType: 'numeric' })
  rate!: string;
}
