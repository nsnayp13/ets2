import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Module } from './Module';

@Entity({ schema: 'membership' })
export class Component {
  @PrimaryKey()
  id!: number;

  @Property({ length: 50 })
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  desc?: string;

  @ManyToOne({ entity: () => Module })
  module!: Module;

  @Property({ columnType: 'text', nullable: true })
  title?: string;
}
