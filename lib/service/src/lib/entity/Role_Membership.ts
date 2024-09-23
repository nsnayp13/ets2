import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Module } from './Module';

@Entity({ schema: 'membership', tableName: 'role' })
export class Role_Membership {
  @PrimaryKey()
  id!: number;

  @Property({ length: 50 })
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property({ length: 50, nullable: true })
  title?: string;

  @ManyToOne({ entity: () => Module })
  module!: Module;

  @Property({ nullable: true })
  priority?: number;
}
