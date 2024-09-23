import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: 'product_image_20230218', schema: 'app' })
export class ProductImage20230218 {
  @PrimaryKey({ columnType: 'int8', nullable: true })
  id?: string;

  @Property({ columnType: 'int8', nullable: true })
  productId?: string;

  @Property({ length: 255, nullable: true })
  imagePath?: string;
}
