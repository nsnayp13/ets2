import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class CompanyDealPeriodicity {
  @PrimaryKey()
  id!: number;

  @Property()
  bxId!: number;

  @Property({ length: 150, nullable: true })
  title?: string;
}
