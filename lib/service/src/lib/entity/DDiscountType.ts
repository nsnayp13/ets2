import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: '_d_discount_type', schema: 'ordr' })
export class DDiscountType {
  @PrimaryKey()
  id!: number;

  @Property({ length: 80, nullable: true })
  name?: string;

  @Property({ columnType: 'float8', nullable: true })
  coef?: string;

  @Property({ nullable: true })
  s?: number;
}
