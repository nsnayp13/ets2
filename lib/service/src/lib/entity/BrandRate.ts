import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Brand } from './Brand';
import { Company } from './Company';

@Entity({ schema: 'marketing' })
export class BrandRate {
  @ManyToOne({ entity: () => Brand, primary: true })
  brand!: Brand;

  @Property()
  rate!: number;

  @PrimaryKey({ length: 4 })
  date!: Date;

  @ManyToOne({ entity: () => Company })
  company!: Company;
}
