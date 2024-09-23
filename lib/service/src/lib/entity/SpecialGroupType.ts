import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt' })
export class SpecialGroupType {
  [OptionalProps]?: 'createTaskManager';

  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property({ length: 250 })
  name!: string;

  @Property({ nullable: true })
  description?: string;

  @Property({ default: false })
  createTaskManager: boolean = false;
}
