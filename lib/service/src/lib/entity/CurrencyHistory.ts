import { Entity, Index, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { DCurrency } from './DCurrency';

@Entity({ schema: 'prdt' })
@Unique({ name: 'currency_history_idx', properties: ['code', 'dt'] })
export class CurrencyHistory {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => DCurrency, fieldName: 'code' })
  code!: DCurrency;

  @Property({ columnType: 'numeric' })
  rate!: string;

  @Index({ name: 'currency_history_idx_dt' })
  @Property({ length: 6 })
  dt!: Date;
}
