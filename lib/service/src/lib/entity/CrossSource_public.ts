import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: 'cross_source' })
export class CrossSource_Public {
  [OptionalProps]?: 'markDeletion';

  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property({ length: 255 })
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property({ default: false })
  markDeletion: boolean = false;

  @Property({ nullable: true })
  priority?: number;
}
