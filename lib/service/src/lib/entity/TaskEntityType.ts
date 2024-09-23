import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'mngr' })
export class TaskEntityType {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255, nullable: true })
  type?: string;
}
