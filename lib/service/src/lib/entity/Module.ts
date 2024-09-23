import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'membership' })
export class Module {
  @PrimaryKey()
  id!: number;

  @Property({ length: 50 })
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;
}
