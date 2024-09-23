import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class EntityParamType {
  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property()
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
