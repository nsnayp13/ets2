import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class CrossDisableRelations {
  [OptionalProps]?: 'dateAdd';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ defaultRaw: 'now()' })
  dateAdd!: Date;

  @Property()
  userId!: number;

  @Property({ fieldName: 'product_id_1', columnType: 'int8' })
  productId1!: string;

  @Property({ fieldName: 'product_id_2', columnType: 'int8' })
  productId2!: string;
}
