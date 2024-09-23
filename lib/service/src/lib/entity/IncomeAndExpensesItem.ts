import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class IncomeAndExpensesItem {
  [OptionalProps]?: 'day' | 'departmentCode';

  @Property()
  code!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property({ length: 255, default: 'ЦБ000003' })
  departmentCode!: string;

  @Property({ default: 1 })
  day: number = 1;

  @Property({ columnType: 'numeric', nullable: true })
  sum?: string;

  @PrimaryKey()
  id!: number;
}
