import { Entity, PrimaryKey, Property, Unique } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class ProductView {
  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property({ length: 100 })
  name!: string;

  @Unique({ name: 'product_view_idref_1c_key' })
  @Property({ fieldName: 'idref_1c', columnType: 'uuid' })
  idref1c!: string;
}
