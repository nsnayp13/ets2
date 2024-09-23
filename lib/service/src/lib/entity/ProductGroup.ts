import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class ProductGroup {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ columnType: 'int8', nullable: true })
  parentId?: string;

  @Property({ length: 255, nullable: true })
  groupName?: string;

  @Property({ length: 255, nullable: true })
  description?: string;

  @Property({ nullable: true })
  productCount?: number;

  @Property({ length: 150, nullable: true })
  imagePath?: string;

  @Property({ length: 255, nullable: true })
  groupNameEn?: string;

  @Property({ columnType: 'int8', nullable: true })
  topId?: string;
}
