import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'marketing' })
export class BrandRateDefault {
  @PrimaryKey({ columnType: 'int8' })
  brandId!: string;

  @Property()
  rate!: number;

  @PrimaryKey({ length: 6 })
  date!: Date;
}
