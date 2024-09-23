import { Entity, Index, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class Test {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;

  @Property({ nullable: true })
  parentId?: number;

  @Index({ name: 'test_idx' })
  @Property({ columnType: 'ltree' })
  lvl!: unknown;
}
